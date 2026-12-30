import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'ontologies', title: 'Ontologies', lessons: [
    {
      slug: 'what-an-ontology-is', title: 'What an Ontology Is',
      real: { name: 'What counts as a COVID-19 death?', text: `In August 2020 the UK changed how it counts COVID-19 deaths. England had counted anyone who had ever tested positive. The new daily figure counted deaths within 28 days of a positive test: 41,329 for the UK on 12 August. A second figure used 60 days or the death certificate. Same word, different counts.`,
        source: ['UK government: new method to record deaths', 'https://www.gov.uk/government/news/new-uk-wide-methodology-agreed-to-record-covid-19-deaths'] },
      code: {
        glossary: { title: 'Definitions', tab: 'Glossary', lang: 'text', src: `
COVID death  A death within 28 days of a
             positive COVID-19 test.
60-day death A death within 60 days, or with
             COVID-19 on the certificate.
Test         One lab result for one person.` },
        thesaurus: { title: 'Word links', tab: 'Thesaurus', lang: 'turtle', src: `
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX t:    <https://id.health.example/topic/>

t:CovidDeath a skos:Concept ;
  skos:prefLabel "COVID-19 death"@en ;
  skos:altLabel  "coronavirus death"@en ;
  skos:broader   t:Death ;
  skos:related   t:PositiveTest .` },
        ontology: { title: 'Rules', tab: 'Ontology', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.health.example/ont#>

ex:CovidDeath a owl:Class ;
  rdfs:subClassOf   ex:Death ;
  owl:disjointWith  ex:Test .
ex:follows a owl:ObjectProperty ;
  rdfs:domain ex:Death ;
  rdfs:range  ex:Test .` },
      },
      scene: {
        plat: panel(-225, -70, 'First method', ['COVID death =', 'ever tested positive'], { w: 165 }),
        fin: panel(0, 60, '28-day method', ['COVID death =', 'test in last 28 days'], { w: 165 }),
        sup: panel(225, -70, '60-day method', ['COVID death =', '60 days or certificate'], { w: 175 }),
        gloss: panel(0, -10, 'Glossary', ['COVID death: within 28 days', '60-day death: or certificate', 'Test: one lab result'], { w: 230 }),
        asset: node(0, -130, 'Death'), svc: node(-140, -20, 'COVID death'), db: node(140, -20, 'Flu death'),
        s1: edge('svc', 'asset', 'broader'), s2: edge('db', 'asset', 'broader'),
        inc: node(-250, 110, 'Positive test'), alt: panel(20, 105, 'also called', ['coronavirus death', 'C19 death'], { w: 150 }),
        rel: edge('svc', 'inc', 'related', { arrow: false }),
        team: node(-270, -110, 'Doctor'), op: edge('team', 'svc', 'certifies'),
        dep: edge('svc', 'inc', 'follows'), rules: panel(75, 125, 'Rules', ['every COVID death is a Death', 'a Death is never a Test', 'only a Death follows a Test'], { w: 230 }),
        mean: slab(-150, -90, 'Ontology: what it means', { a: 270, b: 130 }), store: slab(150, 90, 'Data model: how it is stored', { a: 270, b: 130 }),
        cls: node(-123, -96, 'COVID death'), pg: node(73, 52, 'Prop. graph'), rdf: node(213, 100, 'RDF graph'),
        m1: edge('cls', 'pg', 'guides'), m2: edge('cls', 'rdf', 'guides', { bend: -50 }),
      },
      steps: [
        { title: 'One word, three meanings', kind: 'Problem', add: 'plat fin sup', code: 'glossary',
          tags: [['fin', 'how many died of COVID-19?', { dy: -34, tone: 'bad' }]],
          body: `A minister asks how many people have died of COVID-19. Three methods give three numbers, and each number is right for its own definition.\n\nNo schema catches this. Every table is valid. The **meaning** of the word is what differs, and a policy may rest on the wrong count.` },
        { title: 'Glossary: agree on words', kind: 'Rung 1', add: 'gloss', move: { fin: [0, 135], plat: [-235, -120], sup: [235, -120] }, code: 'glossary', focus: '1-2', state: 'gloss:row0:row1:row2 plat:out fin:out sup:out',
          body: `A glossary is a list of terms with definitions people have agreed on. It is cheap and it settles arguments: all four UK nations could now publish the same daily figure.\n\nIt is written for people. Software cannot use it to tell that a COVID death is also a death.` },
        { title: 'Taxonomy: arrange the kinds', kind: 'Rung 2', drop: 'gloss plat fin sup', add: 'asset svc db s1 s2', state: 's1:new s2:new asset:active', code: 'thesaurus', focus: '4,7',
          body: `A taxonomy puts the terms in a hierarchy, from general to specific. Now a filter on \`Death\` can also return COVID deaths and flu deaths.\n\nThere is one kind of link: broader or narrower. You cannot yet say which test a death is counted against.` },
        { title: 'Thesaurus: synonyms and links', kind: 'Rung 3', add: 'alt inc rel', state: 'alt:row0:row1 rel:new svc:active', code: 'thesaurus', focus: '5-8',
          body: `A thesaurus adds alternative names and a loose "related" link. A search for _coronavirus death_ now finds _COVID-19 death_.\n\n"Related" does not say **how** a death and a test are related. That is enough for search and too vague for counting.` },
        { title: 'Ontology: state the rules', kind: 'Rung 4', drop: 'alt rel', add: 'team op dep rules', state: 'op:new dep:new rules:row0:row1:row2', code: 'ontology', focus: '5-10',
          body: `An ontology names the kinds of thing (**classes**), the relationships (**properties**) and the rules that hold between them. "Related" becomes \`follows\`: a death follows a test.\n\nIt is written in a formal language, so a program can draw conclusions from it. Think of a type system for facts, here about public health. The model is our own illustration.` },
        { title: 'It does not replace the graph', kind: 'Key idea', drop: 'asset svc db team inc rules', add: 'mean store cls pg rdf m1 m2', state: 'cls:found m1:hot m2:hot', code: 'ontology',
          body: `A property graph is a **data model**: nodes, edges and key-value properties. An ontology is a **model of meaning**. They answer different questions, so they are not rivals.\n\nThe same ontology can guide a property graph, an RDF graph (facts stored as subject, property, object) or a warehouse.` },
        { title: 'Climb only as far as you need', kind: 'Rule of thumb', state: 'cls:active pg:active rdf:active', run: 'cls pg', code: 'ontology',
          body: `Each rung costs more to build and to keep correct. Stop at the lowest one that answers your questions.\n\nThe UK's problem was solved with an agreed definition, the first rung. You need an ontology when several systems, or an LLM agent, must interpret the same data the same way.`,
          facts: { title: 'Which rung?', rows: [['Glossary', 'people disagree on words', 'days'], ['Taxonomy', 'filter and roll up', 'a tree'], ['Thesaurus', 'search and tagging', 'SKOS'], ['Ontology', 'shared rules, inference', 'OWL', true]] } },
      ],
      quiz: { q: 'Search over your runbooks misses documents because people write "k8s", "Kubernetes" and "container platform". What should you build first?', options: ['A full ontology with rules about clusters', 'A property graph of every cluster and node', 'A thesaurus with preferred and other labels', 'A stricter schema on the document table'], answer: 2, why: 'The problem is vocabulary, so synonyms and broader terms solve it. Rules and inference add cost and do not improve this search.' },
      sources: [['OWL 2 Primer: what is OWL 2?', 'https://www.w3.org/TR/owl2-primer/'], ['SKOS Primer', 'https://www.w3.org/TR/skos-primer/'], ['gdotv: ontology engineering on RDF and property graphs', 'https://gdotv.com/blog/ontology-modelling-rdf-property-graphs/']],
    },

    {
      slug: 'classes-and-instances', title: 'Classes and Instances',
      real: { name: 'Wikidata mixes up kinds and things', text: `Wikidata sorts its items with two links: "instance of" and "subclass of". Editors often mix them up. A 2025 study sampled items from six fields of knowledge and found structural errors from this mix-up in at least 40% of them. Software that trusts those links then treats one thing as a kind, or a kind as one thing.`,
        source: ['Study of Wikidata\'s classification (arXiv)', 'https://arxiv.org/html/2511.04926v2'] },
      code: {
        good: { title: 'Kinds and things', tab: 'Good', lang: 'turtle', tone: 'good', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX ex:   <https://id.fleet.example/ont#>
PREFIX d:    <https://id.fleet.example/data/>

ex:Airliner rdfs:subClassOf ex:Aircraft .
d:G-BOAC    a ex:Airliner .
d:G-BOAF    a ex:Airliner .` },
        bad: { title: 'Thing as a kind', tab: 'Bad', lang: 'turtle', tone: 'bad', src: `
# same prefixes
ex:Airliner rdfs:subClassOf ex:Aircraft .
ex:G-BOAC   rdfs:subClassOf ex:Airliner .
ex:G-BOAF   rdfs:subClassOf ex:Airliner .

# ?p a ex:Airliner  returns no rows` },
        level: { title: 'Model as a thing', tab: 'Models', lang: 'turtle', src: `
# same prefixes
d:concorde a ex:AircraftModel ;
  ex:engines 4 .

d:G-BOAC a ex:Airliner ;
  ex:hasModel d:concorde .` },
      },
      scene: {
        mach: node(0, -150, 'Aircraft', { badge: 'class' }), serv: node(0, -20, 'Airliner', { badge: 'class' }),
        s7: node(-190, 90, 'G-BOAC'), s8: node(190, 90, 'G-BOAF'),
        sub: edge('serv', 'mach', 'subClassOf'), t7: edge('s7', 'serv', 'a'), t8: edge('s8', 'serv', 'a'),
        i7: edge('s7', 'mach', 'a', { dash: true, bend: -60 }), i8: edge('s8', 'mach', 'a', { dash: true, bend: 60 }),
        b7: edge('s7', 'serv', 'subClassOf'), b8: edge('s8', 'serv', 'subClassOf'),
        q: panel(0, 150, 'all airliners?', ['0 rows'], { w: 120 }),
        mm: node(250, -100, 'AircraftModel', { badge: 'class' }), gp: node(120, 90, 'Concorde'),
        tm: edge('gp', 'mm', 'a'), hm: edge('s7', 'gp', 'hasModel'), mem: node(280, 160, '4'), hg: edge('gp', 'mem', 'engines'),
      },
      steps: [
        { title: 'Kinds and things', kind: 'Concept', add: 'serv s7 s8 t7 t8', code: 'good', focus: '6-7', state: 't7:new t8:new serv:active',
          body: `A museum wants a list of every airliner it can show. \`Airliner\` is a **class**: a kind of thing. \`G-BOAC\` is an **instance**: one particular Concorde, with that registration painted on it.\n\nIn Turtle, the text format for RDF, the word \`a\` links an instance to its class. It is short for \`rdf:type\`.` },
        { title: 'Kinds have broader kinds', kind: 'Concept', add: 'mach sub', code: 'good', focus: '5', state: 'sub:new mach:active serv:active',
          body: `\`subClassOf\` links a class to a more general class. It makes one promise: **every** instance of the first is also an instance of the second.\n\nTest it aloud. "Every airliner is an aircraft" is true, so the link is right.` },
        { title: 'Membership flows upward', kind: 'Inference', add: 'i7 i8', code: 'good', focus: '5-7', state: 'i7:new i8:new mach:found', run: 's7 serv mach',
          body: `Because of that promise, software can conclude that \`G-BOAC\` is an \`Aircraft\`. Nobody wrote it down.\n\nThis resembles inheritance in code, with one difference. Members flow **up** to the parent. The class does not hand down fields or methods.` },
        { title: 'Avoid: a thing as a subclass', kind: 'Avoid', drop: 'i7 i8 t7 t8', add: 'b7 b8 q', code: 'bad', focus: '3-4,6', state: 'b7:hot b8:hot q:row0',
          tags: [['s7', 'is G-BOAC a kind of airliner?', { dy: 72, tone: 'bad' }]],
          body: `English uses "is a" for both links, so they get mixed up, as on Wikidata. Here each plane became a subclass.\n\nThe file loads without error. But ask for all instances of \`Airliner\` and the museum gets an empty list, because there are no instances, only narrower kinds.` },
        { title: 'Prefer: one link for each meaning', kind: 'Prefer', drop: 'b7 b8 q', add: 't7 t8', code: 'good', focus: '5-7', state: 't7:new t8:new s7:found s8:found',
          tags: [['serv', '2 rows', { dx: 95, dy: 10, tone: 'good' }]],
          body: `Say both sentences. "\`G-BOAC\` is **one** airliner" gives an instance. "An airliner is **a kind of** aircraft" gives a subclass.\n\nIf you can have two of it, it is a class. If it carries its own registration or serial number, it is an instance.` },
        { title: 'The level is your decision', kind: 'Judgement', drop: 's8 mach', add: 'mm gp tm hm mem hg', move: { serv: [-190, -60], s7: [-130, 100] }, code: 'level', focus: '2-6', state: 'gp:found hm:new tm:new hg:new',
          body: `Is Concorde a kind of airliner or a thing? Here it has facts of its own, such as four engines. So make it an instance of \`AircraftModel\`. Wikidata chose differently: there, \`G-BOAC\` is an instance of Concorde.\n\n\`hasModel\` links two things: an **object property**. \`engines\` holds a plain value: a **datatype property**.` },
        { title: 'Let the questions decide', kind: 'Rule of thumb', code: 'level', state: 's7:active gp:active', run: 's7 gp mem',
          body: `Instances are the most specific things you will ever ask about. A book on aviation history may stop at models. A maintenance log needs each plane.\n\nPick the level from your questions, then keep to it. Mixing levels under one class gives wrong counts.`,
          facts: { title: 'Class or instance?', rows: [['Airliner', 'has many members', 'class'], ['G-BOAC', 'has a registration', 'instance'], ['Concorde', 'has its own facts', 'instance', true], ['Retired', 'a value, not a kind', 'instance']] } },
      ],
      quiz: { q: 'You model cloud regions. `eu-west` must carry a carbon score, and services link to it. How should `eu-west` appear?', options: ['As an instance of Region', 'As a subclass of Region', 'As a superclass of its services', 'As a class with no parent'], answer: 0, why: 'It is one particular region with its own facts and incoming links. A subclass would mean "a kind of region", whose members are other regions.' },
      sources: [['Ontology Development 101: class or instance', 'https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html'], ['RDF Schema 1.1', 'https://www.w3.org/TR/rdf-schema/']],
    },

    {
      slug: 'inference-with-rdfs', title: 'Inference with RDFS',
      real: { name: 'Gene Ontology: facts that move up', text: `The Gene Ontology records what the products of genes do, often with a very specific term. A search for the broad term should still find them. So its rule is that annotations propagate up to parent terms: a protein that enables "protein kinase activity" also enables "enzyme activity".`,
        source: ['Gene Ontology: annotation principles', 'https://geneontology.org/docs/go-annotations/'] },
      code: {
        rules: { title: 'RDFS rules', tab: 'Rules', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX ex:   <https://id.lab.example/ont#>
PREFIX d:    <https://id.lab.example/data/>

ex:KinaseActivity rdfs:subClassOf ex:EnzymeActivity .
ex:enables rdfs:subPropertyOf ex:capableOf .
ex:enables rdfs:domain        ex:Protein .
ex:enables rdfs:range         ex:Activity .` },
        wrong: { title: 'Wrong fact', tab: 'Bad', lang: 'turtle', tone: 'bad', src: `
# same prefixes, same ontology
d:paper-88 ex:enables d:cdk1-activity .

# what RDFS concludes, with no error:
d:paper-88 a ex:Protein .` },
        multi: { title: 'Two domains', tab: 'Two', lang: 'turtle', tone: 'bad', src: `
# same prefixes
ex:enables rdfs:domain ex:Protein .
ex:enables rdfs:domain ex:RNA .

d:CDK1 ex:enables d:cdk1-activity .
# concluded: a Protein and also an RNA` },
        fix: { title: 'One domain', tab: 'Good', lang: 'turtle', tone: 'good', src: `
# same prefixes
ex:Protein rdfs:subClassOf ex:GeneProduct .
ex:RNA     rdfs:subClassOf ex:GeneProduct .
ex:enables rdfs:domain     ex:GeneProduct .

# to reject bad data, add a SHACL shape` },
      },
      scene: {
        api: node(225, -130, 'KinaseActivity', { badge: 'class' }), svc: node(-25, -130, 'EnzymeActivity', { badge: 'class' }), teamC: node(-210, -130, 'Protein', { badge: 'class' }),
        pay: node(-210, 80, 'CDK1'), bill: node(170, 80, 'cdk1-activity'),
        sub: edge('api', 'svc', 'subClassOf'), tb: edge('bill', 'api', 'a'), op: edge('pay', 'bill', 'enables'),
        ib: edge('bill', 'svc', 'a', { dash: true }), ans: edge('pay', 'bill', 'capableOf', { dash: true, bend: 55 }), ip: edge('pay', 'teamC', 'a', { dash: true }),
        rep: node(-210, 80, 'paper-88'), wop: edge('rep', 'bill', 'enables'), wt: edge('rep', 'teamC', 'a', { dash: true }),
        ven: node(0, -40, 'RNA', { badge: 'class' }), iv: edge('pay', 'ven', 'a', { dash: true }),
        oper: node(-90, -160, 'GeneProduct', { badge: 'class' }), to: edge('teamC', 'oper', 'subClassOf'), vo: edge('ven', 'oper', 'subClassOf'), io: edge('pay', 'oper', 'a', { dash: true }),
        shacl: panel(190, 30, 'SHACL check', ['subject is a Protein', 'or an RNA'], { w: 150 }),
      },
      around: `
        api: <cdk2-activity, <mapk1-activity, <src-activity
        svc: <Hydrolase, <Oxidoreductase
        teamC: <CDK2, <MAPK1, <SRC, <LYZ, <CAT, <LDHA
        cdk2-activity: <CDK2
        mapk1-activity: <MAPK1
        src-activity: <SRC
        Hydrolase: <lyz-activity
        lyz-activity: <LYZ
        Oxidoreductase: <cat-activity, <ldha-activity
        cat-activity: <CAT
        ldha-activity: <LDHA
        CDK2: <paper-31, <paper-40
        MAPK1: <paper-40
        LDHA: <paper-52`,
      steps: [
        { title: 'A subclass adds a type', near: 'api', kind: 'Inference', add: 'api svc bill sub tb ib', code: 'rules', focus: '5', state: 'ib:new svc:found', run: 'bill api svc',
          body: `A researcher searches for enzymes. The data only says that \`cdk1-activity\` is a \`KinaseActivity\`, so a plain search misses it.\n\nRDFS is a small vocabulary whose statements are **rules that add facts**. Every \`KinaseActivity\` is an \`EnzymeActivity\`, so this one is too. The dashed edge is inferred: a reasoner added it, no curator wrote it. The same rule covers the small activities beside it. Paper ids are invented.` },
        { title: 'A subproperty adds an edge', kind: 'Inference', add: 'pay op ans', code: 'rules', focus: '6', state: 'op:hot ans:new',
          body: `Properties can have parents too. Whatever \`enables\` an activity is also \`capableOf\` it. \`CDK1\` is a real human protein. The model around it is simplified.\n\nLoad the specific fact and query the general one. A search for what is capable of this activity finds \`CDK1\`, even though that edge was never loaded.` },
        { title: 'Domain and range add types', near: 'teamC', kind: 'Inference', add: 'teamC ip', code: 'rules', focus: '7-8', state: 'ip:new teamC:found op:hot',
          body: `\`domain\` names the class of whatever sits on the left of a property. \`range\` does the same for the right.\n\nThey read like column types, but they work in the other direction. Because \`CDK1\` enables something, it is concluded to be a \`Protein\`. So is every small disc that enables an activity.` },
        { title: 'Avoid: domain as a check', kind: 'Avoid', drop: 'pay', add: 'rep wop wt', code: 'wrong', focus: '2,5', state: 'rep:found wop:hot wt:new',
          tags: [['rep', 'now a Protein', { dy: 72, tone: 'bad' }]],
          body: `A loader bug puts a paper id where the protein should be. A database with typed columns would reject it.\n\nRDFS reports no error. It concludes that the paper **is a protein**. One bad row has now created a false fact, and every researcher who lists proteins gets a journal article.` },
        { title: 'Avoid: two domains', alone: true, kind: 'Avoid', drop: 'rep api', add: 'pay op ip ven iv', code: 'multi', focus: '2-3,6', state: 'ip:new iv:new pay:found', move: { svc: [220, -130] },
          tags: [['ven', 'both, not either', { dy: 74, tone: 'bad' }]],
          body: `RNA molecules can enable activities too, so someone adds a second domain. That reads like "protein or RNA".\n\nThe standard says **and**. Anything that enables an activity is now both a protein and an RNA. \`CDK1\` just became an RNA, and every count of either kind is wrong.` },
        { title: 'Prefer: general, then validate', alone: true, kind: 'Prefer', drop: 'ip iv svc', add: 'oper to vo io shacl', code: 'fix', focus: '2-6', move: { teamC: [-280, -60], oper: [-90, -170], ven: [90, -80], pay: [-170, 110], bill: [170, 150] }, state: 'io:new to:new vo:new oper:found shacl:row0:row1',
          body: `Point the domain at one class that is true for every user of the property, here \`GeneProduct\`, or leave it out.\n\nThen put the rejecting rule in SHACL, a separate validation language. RDFS says what follows from the data. SHACL says whether the data is acceptable.` },
        { title: 'Pay on write or on read', alone: true, kind: 'Trade-off', drop: 'shacl', code: 'rules', state: 'io:hot op:hot oper:active', run: 'pay oper',
          body: `Inferred facts have to be computed at some point. Do it on load and reads are fast, but storage grows and deletes need care. Do it per query and data stays small, but queries do more work.\n\nFind out which one your store does before you size it.`,
          facts: { title: 'What each statement adds', rows: [['subClassOf', 'instance', 'a type'], ['subPropertyOf', 'pair of things', 'an edge'], ['domain', 'left side', 'a type'], ['range', 'right side', 'a type']], note: 'None of the four can reject a fact.' } },
      ],
      quiz: { q: 'A property `approves` has domain `Manager`. An intern is loaded as approving an invoice. What does an RDFS reasoner do?', options: ['Rejects the approval at load time', 'Concludes that the intern is a Manager', 'Drops the domain for this one fact', 'Marks the approval as unverified'], answer: 1, why: 'Domain adds a type to the subject. If your access rules read the Manager type, this is a security defect, so check such facts with SHACL first.' },
      sources: [['Relation Ontology: enables', 'https://www.ebi.ac.uk/ols4/ontologies/ro/properties/http%253A%252F%252Fpurl.obolibrary.org%252Fobo%252FRO_0002327'], ['RDF Schema 1.1: domain and range', 'https://www.w3.org/TR/rdf-schema/#ch_domain'], ['Neo4j: graph types compared with RDF and SHACL', 'https://neo4j.com/blog/developer/neo4j-graph-type-a-pragmatic-comparison-with-the-rdf-shacl-world/'], ['OOPS! pitfall catalogue (P19)', 'https://oops.linkeddata.es/catalogue.jsp']],
    },

    {
      slug: 'owl-axioms', title: 'OWL Axioms',
      real: { name: 'Wrong conclusions in SNOMED CT', text: `SNOMED CT is a medical terminology whose class tree is partly computed from logical definitions. A 2011 audit found major problems around heart attack, diabetes and hypertension. Most were systematic, not single typing mistakes. In many cases the root cause could only be found with a classifier, the software that computes the tree.`,
        source: ['Rector et al., JAMIA 2011', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3128394/'] },
      code: {
        props: { title: 'Axioms', tab: 'Axioms', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.clinic.example/ont#>
PREFIX d:    <https://id.clinic.example/data/>

ex:partOf a owl:TransitiveProperty ;
  owl:inverseOf ex:hasPart .
ex:Bacterium owl:disjointWith ex:Virus .

d:finger ex:partOf d:hand .
d:hand   ex:partOf d:upper-limb .
d:isolate-3 a ex:Bacterium , ex:Virus .` },
        def: { title: 'Define', tab: 'Full', lang: 'turtle', tone: 'good', src: `
# same prefixes
ex:BacterialCase owl:equivalentClass [
  a owl:Restriction ;
  owl:onProperty     ex:infectedBy ;
  owl:someValuesFrom ex:Bacterium ] .

d:case-12   ex:infectedBy d:isolate-7 .
d:isolate-7 a ex:Bacterium .
# concluded: d:case-12 a ex:BacterialCase` },
        prim: { title: 'Half', tab: 'Half', lang: 'turtle', tone: 'bad', src: `
# same prefixes
ex:BacterialCase rdfs:subClassOf [
  a owl:Restriction ;
  owl:onProperty     ex:infectedBy ;
  owl:someValuesFrom ex:Bacterium ] .

# d:case-12 is not classified as bacterial` },
        trust: { title: 'Contact', tab: 'Contact', lang: 'turtle', tone: 'bad', src: `
# same prefixes
ex:metWith a owl:ObjectProperty ,
             owl:TransitiveProperty .
d:patient-1 ex:metWith d:nurse-2 .
d:nurse-2   ex:metWith d:visitor-9 .
# concluded: d:patient-1 ex:metWith d:visitor-9` },
      },
      scene: {
        ana: node(-260, 90, 'finger'), sre: node(-60, 0, 'hand'), plat: node(140, -90, 'upper limb'),
        m1: edge('ana', 'sre', 'partOf'), m2: edge('sre', 'plat', 'partOf'), m3: edge('ana', 'plat', 'partOf', { dash: true, bend: 80 }),
        h1: edge('plat', 'sre', 'hasPart', { dash: true, bend: 60 }),
        hum: node(-160, -110, 'Bacterium', { badge: 'class' }), sa: node(160, -110, 'Virus', { badge: 'class' }), bot: node(0, 90, 'isolate-3'),
        dj: edge('hum', 'sa', 'disjointWith', { arrow: false }), b1: edge('bot', 'sa', 'a'), b2: edge('bot', 'hum', 'a'),
        pat: node(-260, 90, 'case-12'), role: node(0, 100, 'isolate-7'), adm: node(220, 10, 'Bacterium', { badge: 'class' }), priv: node(-120, -120, 'BacterialCase', { badge: 'class' }),
        hr: edge('pat', 'role', 'infectedBy'), ra: edge('role', 'adm', 'a'), ip: edge('pat', 'priv', 'a', { dash: true }),
        cond: panel(110, -140, 'condition', ['infectedBy some Bacterium'], { w: 195 }),
        prod: node(-230, 70, 'patient-1'), build: node(0, -20, 'nurse-2'), vend: node(230, 70, 'visitor-9'),
        t1: edge('prod', 'build', 'metWith'), t2: edge('build', 'vend', 'metWith'), t3: edge('prod', 'vend', 'metWith', { dash: true }),
      },
      around: `
        ana: <fingernail, <knuckle
        sre: <thumb, <palm, <index finger
        plat: <forearm, <elbow, <upper arm
        thumb: <thumbnail
        forearm: <radius, <ulna
        upper arm: <humerus
        prod: patient-4, porter-1, doctor-3
        build: <patient-4, <patient-6, <patient-8, <doctor-3, nurse-5, visitor-2
        vend: visitor-2, visitor-11, <porter-1
        nurse-5: patient-14, patient-15
        patient-6: visitor-12`,
      steps: [
        { title: 'Let a property chain', near: 'ana sre plat', kind: 'Property', add: 'ana sre plat m1 m2 m3', code: 'props', focus: '6,10-11', state: 'm1:hot m2:hot m3:new', run: 'ana sre plat',
          body: `A doctor asks for all injuries of the upper limb. A cut finger must be in the answer.\n\nOWL is a language that builds on RDFS and says more. Each statement in it is an **axiom**: something you declare to be true. Mark \`partOf\` as **transitive**: the finger is part of the hand, the hand is part of the upper limb, so the finger is too. The same goes for every small part shown.` },
        { title: 'Read it from both ends', kind: 'Property', drop: 'm3', add: 'h1', code: 'props', focus: '7', state: 'm2:hot h1:new', run: 'plat sre',
          body: `\`inverseOf\` says two properties are the same link seen from opposite ends. Load \`partOf\` and queries can use \`hasPart\`.\n\nOther switches include **symmetric** (\`adjacentTo\` holds in both directions) and **functional** (at most one value).` },
        { title: 'Kinds that cannot overlap', kind: 'Class', drop: 'ana sre plat', add: 'hum sa bot dj b1 b2', code: 'props', focus: '8,12', state: 'dj:hot b1:new b2:new bot:found',
          tags: [['bot', 'contradiction', { dy: 72, tone: 'bad' }]],
          body: `OWL assumes that classes may overlap unless you say otherwise. **Disjoint** says they share no members. Two labs typed \`isolate-3\` differently, and now that contradiction can be detected.\n\nFix it quickly: under standard OWL semantics anything follows from an inconsistent ontology, so one bad record can make every answer meaningless.` },
        { title: 'Define a class by a condition', kind: 'Prefer', drop: 'hum sa bot', add: 'pat role adm priv hr ra ip cond', code: 'def', focus: '2-5,9', state: 'cond:row0 hr:hot ra:hot ip:new priv:found',
          body: `A **restriction** is a class described by a property: everything with some \`infectedBy\` link to a \`Bacterium\`.\n\n\`equivalentClass\` makes that a full definition. Whoever meets the condition is in the class. \`case-12\` becomes a \`BacterialCase\` without anyone maintaining a list. The records here are made up.` },
        { title: 'Avoid: half a definition', kind: 'Avoid', drop: 'ip', code: 'prim', focus: '2,7', state: 'priv:out hr:hot ra:hot cond:row0 pat:active',
          tags: [['pat', 'never classified', { dy: 72, tone: 'bad' }]],
          body: `Swap in \`subClassOf\` and the arrow points one way. Every bacterial case has a bacterium, but having a bacterium does **not** make it a bacterial case.\n\nNothing fails. The ward's list of bacterial cases just comes back empty, which looks like good news.` },
        { title: 'Avoid: a rule that is not true', near: 'build', kind: 'Avoid', drop: 'pat role adm priv cond', add: 'prod build vend t1 t2 t3', code: 'trust', focus: '3,6', state: 't1:hot t2:hot t3:new vend:found', run: 'prod build vend',
          tags: [['vend', 'met patient-1?', { dy: 72, tone: 'bad' }]],
          body: `The patient met the nurse. The nurse met a visitor. A transitive \`metWith\` concludes that the patient met the visitor, which never happened. Everyone else around this nurse gets false links too.\n\nAn infection may still travel that way, but that is a path to query, with dates at each step. An axiom applies to every present and future fact, so look for a counterexample first.` },
        { title: 'Add axioms that earn a place', kind: 'Rule of thumb', drop: 't3', code: 'props', state: 'prod:active build:active vend:active t1:hot t2:hot',
          tags: [['build', 'no shortcut edge', { dy: -62, tone: 'good' }]],
          body: `Each axiom should either answer a question you have or catch a mistake you fear. If it does neither, leave it out.\n\nRun a reasoner in CI and review the **new** inferred facts as you would review a code change.`,
          facts: { title: 'What the axiom gives you', rows: [['Transitive, inverse', 'new edges', 'infer'], ['equivalentClass', 'new types', 'classify', true], ['disjointWith', 'contradictions', 'detect'], ['functional', 'merged identities', 'careful']] } },
      ],
      quiz: { q: 'You want every workload that stores card data to be classified as `InScopeForPci` automatically. Which axiom does it?', options: ['InScopeForPci subClassOf (stores some CardData)', 'Range of stores is CardData', 'InScopeForPci disjointWith Workload', 'InScopeForPci equivalentClass (stores some CardData)'], answer: 3, why: 'Only the equivalence works in both directions, so meeting the condition is enough for membership. With subClassOf the class stays empty until someone fills it by hand.' },
      sources: [['SNOMED CT: definitions as relationships', 'https://docs.snomed.org/snomed-ct-specifications/snomed-ct-release-file-specification/logical-model/2.3-concept-definitions/2.3.4-representing-concept-definitions/2.3.4.1-concept-definitions-represented-as-relationships'], ['OWL 2 Primer', 'https://www.w3.org/TR/owl2-primer/'], ['OOPS! pitfall catalogue (P16, P29)', 'https://oops.linkeddata.es/catalogue.jsp']],
    },

    {
      slug: 'open-world', title: 'The Open World',
      real: { name: 'Wikidata: "no value" is a fact', text: `On Wikidata, a missing fact may only mean that nobody has added it yet. So editors need a way to record absence. Elizabeth I has "no value" for child: a positive statement that she had no children. Shakespeare has "unknown value" for date of birth: a statement that the information was not preserved.`,
        source: ['Wikidata help: unknown or no values', 'https://www.wikidata.org/wiki/Help:Statements#Unknown_or_no_values'] },
      code: {
        sql: { title: 'Closed world', tab: 'SQL', lang: 'sql', src: `
SELECT p.name
FROM person p
WHERE NOT EXISTS (
  SELECT 1 FROM parent_of c
  WHERE c.parent_id = p.id )
-- George III, Edward VI` },
        owl: { title: 'Open world', tab: 'OWL', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.history.example/ont#>
PREFIX d:    <https://id.history.example/data/>

ex:Person rdfs:subClassOf [
  a owl:Restriction ;
  owl:onProperty     ex:hasMother ;
  owl:someValuesFrom ex:Person ] .
d:george-iii a ex:Person .  # no mother stated: no error` },
        same: { title: 'One or two?', tab: 'Names', lang: 'turtle', src: `
# same prefixes
ex:hasMother a owl:ObjectProperty ,
               owl:FunctionalProperty .
d:george-iii ex:hasMother d:augusta .
d:george-iii ex:hasMother d:charlotte .
# concluded: d:augusta owl:sameAs d:charlotte

# add this, and two mothers is a contradiction
[] a owl:AllDifferent ;
   owl:distinctMembers ( d:augusta d:charlotte ) .` },
        sparql: { title: 'Not recorded', tab: 'SPARQL', lang: 'sparql', src: `
PREFIX ex: <https://id.history.example/ont#>
SELECT ?person WHERE {
  ?person a ex:Person .
  FILTER NOT EXISTS {
    ?person ex:hasChild ?child }
}` },
      },
      scene: {
        inv: node(-190, -100, 'Henry VIII', { badge: 'Person' }), logs: node(-190, 90, 'George III', { badge: 'Person' }), k1: node(40, -100, 'Edward VI', { badge: 'Person' }),
        e1: edge('inv', 'k1', 'hasChild'),
        res: panel(210, 60, 'NOT EXISTS result', ['George III', 'Edward VI'], { w: 160 }), unk: panel(210, 60, 'is he childless?', ['yes: not provable', 'no: not provable', 'so: unknown'], { w: 170 }),
        k2: node(40, 90, 'some mother'), e2: edge('logs', 'k2', 'hasMother', { dash: true }),
        red: node(70, -90, 'Augusta'), blue: node(70, 110, 'Charlotte'), o1: edge('logs', 'red', 'hasMother'), o2: edge('logs', 'blue', 'hasMother'),
        sm: edge('red', 'blue', 'sameAs', { dash: true, arrow: false }), df: edge('red', 'blue', 'different', { arrow: false }),
      },
      around: `
        inv: House of Tudor, Greenwich Palace, Hampton Court, Mary Rose, Trinity College, Act of Supremacy, Windsor Castle, Westminster Abbey
        k1: House of Tudor, Greenwich Palace, Hampton Court, Westminster Abbey
        logs: House of Hanover, Kew Palace, Windsor Castle, Norfolk House, Royal Academy, Buckingham House, Westminster Abbey, Regency Act 1811
        Greenwich Palace: London
        Norfolk House: London
        Royal Academy: London
        Mary Rose: Portsmouth
        Trinity College: Cambridge`,
      steps: [
        { title: 'SQL: no row means no', kind: 'Closed world', add: 'inv logs k1 e1 res', code: 'sql', focus: '3-6', state: 'logs:found k1:found res:row0:row1',
          body: `A history site wants a list of kings without children. Its copy holds palaces, laws and houses, but no child row for George III or Edward VI, so SQL lists both. Edward had no children. George had many, and nobody had loaded them.\n\nThis is the **closed-world assumption**: what the database does not contain is taken to be false. It fits data you own and keep complete.` },
        { title: 'OWL: no fact means unknown', kind: 'Open world', drop: 'res', add: 'unk', code: 'owl', focus: '10', state: 'logs:active unk:row2',
          body: `OWL makes the **open-world assumption**. A missing fact is missing, not false. Another source may know the children of George III.\n\nThis suits data merged from many sources, like Wikidata, where nobody holds the full picture. It is the wrong default when your job is to find the gaps.` },
        { title: 'A required value is not checked', alone: true, kind: 'Surprise', drop: 'unk', add: 'k2 e2', code: 'owl', focus: '6-10', state: 'k2:ghost e2:new',
          tags: [['k2', 'someone, unnamed', { dx: 0, dy: 72, tone: 'accent' }]],
          body: `You add an axiom: every person has some mother. It looks like \`NOT NULL\`.\n\nThe reasoner does not complain about George III. It concludes that a mother **exists** and that we do not know who. An unknown mother is a fine answer in an open world.` },
        { title: 'Two names can be one thing', alone: true, kind: 'Avoid', drop: 'inv k1 k2', add: 'red blue o1 o2 sm', move: { logs: [-190, 10] }, code: 'same', focus: '3-6', state: 'o1:hot o2:hot sm:new red:found blue:found',
          tags: [['blue', 'merged', { dy: 74, tone: 'bad' }]],
          body: `You declare that a person has at most one mother, expecting a uniqueness check. Then a faulty import adds Charlotte, who was his wife.\n\nOWL has **no unique name assumption**: two names may refer to the same thing. So it concludes that his mother and his wife are one person, and their facts are pooled.` },
        { title: 'Say that they are different', alone: true, kind: 'Prefer', drop: 'sm', add: 'df', code: 'same', focus: '8-10', state: 'df:new o1:hot o2:hot logs:found',
          tags: [['logs', 'conflict found', { dy: 72, tone: 'good' }]],
          body: `State that the two women are distinct and the same data becomes a contradiction a reasoner can report.\n\nThis only covers people you listed. If your aim is to stop bad records, use a SHACL shape instead. It counts names and needs no such list.` },
        { title: 'SPARQL reads what is stored', kind: 'In practice', drop: 'red blue', add: 'inv k1 e1 res', move: { logs: [-190, 90] }, code: 'sparql', focus: '4-5', state: 'logs:found k1:found res:row0:row1', run: 'inv k1 logs',
          body: `SPARQL, the RDF query language, does let you test for absence. \`FILTER NOT EXISTS\` returns George III and Edward VI.\n\nRead the result with care. It means "no child is **recorded**", and that is what the site should say.` },
        { title: 'Choose the world on purpose', kind: 'Rule of thumb', code: 'sparql', state: 'inv:active logs:active k1:active',
          body: `Ask one question of each dataset: if a fact is missing, whose problem is it?\n\nIf your own pipeline should have loaded it, close the world and validate. If the data comes from others, keep it open. When you know that nothing exists, record that, as Wikidata does for Elizabeth I.`,
          facts: { title: 'Missing fact means', rows: [['SQL', 'NOT EXISTS', 'false'], ['OWL reasoner', 'axioms', 'unknown', true], ['SPARQL', 'NOT EXISTS', 'not stored'], ['SHACL', 'minCount', 'violation']] },
          note: ['With LLM agents', 'Pass "not recorded" to the model as those words. An empty result is easily read as "no".'] },
      ],
      quiz: { q: 'An OWL axiom says every Employee has some manager. You load 500 employees with no manager and run a reasoner. What do you see?', options: ['500 errors, one per employee', 'The employees lose their type', 'No errors, managers are assumed to exist', 'The load is rolled back'], answer: 2, why: 'In an open world the managers exist but are unnamed. To find the 500 gaps, use a SHACL minCount or a NOT EXISTS query.' },
      sources: [['OWL 2 Primer: OWL is not a database framework', 'https://www.w3.org/TR/owl2-primer/'], ['Neo4j: why OWL will not reject a write', 'https://neo4j.com/blog/developer/neo4j-graph-type-a-pragmatic-comparison-with-the-rdf-shacl-world/'], ['SPARQL 1.1: negation', 'https://www.w3.org/TR/sparql11-query/#negation']],
    },

    {
      slug: 'shacl-shapes', title: 'SHACL Shapes',
      real: { name: 'The European Data Portal', text: `The EU's data portal collects dataset descriptions from national portals. They should follow one profile, DCAT-AP, so the portal checks them against SHACL shapes. One issue is enough to fail. The 2025 maturity report found that only 26% of the distributions assessed complied.`,
        source: ['EU Open Data Maturity Report 2025', 'https://data.europa.eu/sites/default/files/2025-12/2025_odm_report_5.pdf'] },
      code: {
        data: { title: 'Input', tab: 'Data', lang: 'turtle', src: `
PREFIX dcat: <http://www.w3.org/ns/dcat#>
PREFIX dct:  <http://purl.org/dc/terms/>
PREFIX foaf: <http://xmlns.com/foaf/0.1/>
PREFIX ex:   <https://id.portal.example/ont#>
PREFIX d:    <https://id.portal.example/data/>

d:air-quality a dcat:Dataset ;
  ex:stars 4 ;
  dct:publisher d:env-agency .
d:env-agency a foaf:Agent .

d:bus-stops a dcat:Dataset ;
  ex:stars "high" .` },
        shape: { title: 'Shape', tab: 'Shape', lang: 'turtle', tone: 'good', src: `
PREFIX sh:   <http://www.w3.org/ns/shacl#>
PREFIX xsd:  <http://www.w3.org/2001/XMLSchema#>
PREFIX dcat: <http://www.w3.org/ns/dcat#>
PREFIX dct:  <http://purl.org/dc/terms/>
PREFIX foaf: <http://xmlns.com/foaf/0.1/>
PREFIX ex:   <https://id.portal.example/ont#>

ex:DatasetShape a sh:NodeShape ;
  sh:targetClass dcat:Dataset ;
  sh:property [ sh:path dct:publisher ;
    sh:minCount 1 ; sh:maxCount 1 ;
    sh:class foaf:Agent ] ;
  sh:property [ sh:path ex:stars ;
    sh:datatype xsd:integer ;
    sh:minInclusive 1 ; sh:maxInclusive 5 ] .` },
        report: { title: 'Result', tab: 'Report', lang: 'turtle', src: `
PREFIX sh:  <http://www.w3.org/ns/shacl#>
PREFIX dct: <http://purl.org/dc/terms/>
PREFIX d:   <https://id.portal.example/data/>

[] a sh:ValidationReport ;
  sh:conforms false ;
  sh:result [ a sh:ValidationResult ;
    sh:focusNode    d:bus-stops ;
    sh:resultPath   dct:publisher ;
    sh:resultSeverity sh:Violation ;
    sh:sourceConstraintComponent
      sh:MinCountConstraintComponent ] .` },
        miss: { title: 'No-op', tab: 'Silent', lang: 'turtle', tone: 'bad', src: `
# same prefixes, subclass link is missing
d:rivers a dcat:DatasetSeries ;
  ex:stars "high" .

# in the data graph, add:
# dcat:DatasetSeries rdfs:subClassOf dcat:Dataset .` },
      },
      scene: {
        bill: node(-250, -90, 'air-quality', { badge: 'Dataset' }), pay: node(-40, -140, 'env-agency', { badge: 'Agent' }), srch: node(-250, 90, 'bus-stops', { badge: 'Dataset' }),
        o: edge('bill', 'pay', 'publisher'), t1: panel(-90, -26, 'air-quality', ['stars 4'], { w: 110 }), t2: panel(-90, 110, 'bus-stops', ['stars "high"', 'no publisher'], { w: 115 }),
        shape: panel(190, -60, 'DatasetShape', ['target: every Dataset', 'publisher: exactly 1 Agent', 'stars: integer, 1 to 5'], { w: 210 }),
        f1: edge('shape', 'bill', 'checks', { dash: true, at: 0.4 }), f2: edge('shape', 'srch', 'checks', { dash: true, at: 0.3 }),
        rep: panel(190, 120, 'Report: conforms false', ['bus-stops: publisher minCount', 'bus-stops: stars datatype', 'bus-stops: stars min, max'], { w: 225 }),
        ext: node(-270, 0, 'Harvester'), gate: node(-60, 0, 'SHACL'), graph: node(190, -90, 'Catalogue'), quar: node(190, 110, 'Quarantine'),
        g1: edge('ext', 'gate', 'records'), g2: edge('gate', 'graph', 'conforms'), g3: edge('gate', 'quar', 'violations'),
        led: node(-200, 100, 'rivers', { badge: 'DatasetSeries' }), nofo: panel(150, 120, 'Report: conforms true', ['focus nodes: 0'], { w: 190 }),
        rep2: panel(150, 120, 'Report: conforms false', ['focus nodes: 1', 'rivers: publisher minCount'], { w: 210 }), f3: edge('shape', 'led', 'checks', { dash: true }),
      },
      around: `
        bill: hourly.csv, stations.json, Air API, Environment, Licence CC BY, Hourly, Berlin
        srch: stops.csv, stops.zip, Transport, Licence CC BY, Berlin
        hourly.csv: CSV, Licence CC BY
        stations.json: JSON
        Air API: JSON, API manual
        stops.csv: CSV
        stops.zip: ZIP
        Environment: Theme list
        Transport: Theme list
        Berlin: Germany`,
      steps: [
        { title: 'Two records, one is broken', kind: 'Problem', add: 'bill pay srch o t1 t2', code: 'data', focus: '12-13', state: 'srch:found t2:row0:row1',
          body: `A portal collects dataset records from many agencies. \`bus-stops\` arrives with no publisher and a star rating of "high". A user who finds an error in it has nobody to write to.\n\nAn OWL reasoner accepts the missing publisher, because missing only means unknown. You need something that says **no**. The records and the star rating are invented, and the code shows only what the shape will check.` },
        { title: 'A shape picks its targets', kind: 'Concept', drop: 'pay t1 t2', add: 'shape f1 f2', code: 'shape', focus: '8-9', state: 'f1:new f2:new shape:row0 bill:active srch:active',
          body: `SHACL is the W3C language for validating RDF data. A **shape** is a set of conditions plus a target.\n\nHere the target is every \`Dataset\`. The nodes it selects are called **focus nodes**. The files, themes and licences around them are not datasets, so this shape skips them. SHACL looks at the data as given: a missing value counts as missing.` },
        { title: 'Conditions on each property', alone: true, kind: 'Prefer', add: 't1 t2', code: 'shape', focus: '10-15', state: 'shape:row1:row2 t1:row0 t2:row0:row1 srch:found',
          body: `Each property shape names a path and its limits: how many values, which class, which datatype, which range. This shape is our own, and stricter than DCAT-AP about publishers.\n\nCompare this with OWL. There, "at most one publisher" could merge two agencies. Here it is counted, and a second publisher is a violation.` },
        { title: 'The result is a report', alone: true, kind: 'Output', drop: 't1 t2 f1', add: 'rep', code: 'report', focus: '6-12', state: 'rep:row0:row1:row2 srch:found f2:hot bill:out',
          body: `Validation returns a report, and the report is RDF too. Each result names the node, the property and the constraint that failed.\n\nThat makes it usable by programs. You can send it to the agency, or to an LLM that drafted the record, as a precise request to try again.` },
        { title: 'A report stops nothing by itself', alone: true, kind: 'Architecture', drop: 'bill srch shape rep', add: 'ext gate graph quar g1 g2 g3', code: 'report', focus: '6', state: 'gate:found g3:hot quar:active', run: 'ext gate quar',
          body: `The standard defines validation. It does not say when to run it. Some triplestores can validate inside the transaction. Otherwise you place the check yourself.\n\nPut it between the harvester and the catalogue, and send failures to a queue somebody owns.` },
        { title: 'Avoid: a check that checks nothing', alone: true, kind: 'Avoid', drop: 'ext gate graph quar', add: 'led shape nofo', move: { shape: [150, -60] }, code: 'miss', focus: '2-3,6', state: 'led:found shape:row0 nofo:row0',
          tags: [['nofo', 'green, and wrong', { dy: 86, tone: 'bad' }]],
          body: `\`rivers\` is a \`DatasetSeries\`. The shape targets \`Dataset\`. DCAT makes every series a dataset, but that triple is not in the data graph. SHACL finds no focus nodes.\n\nZero nodes, zero violations, so \`conforms true\`. The portal publishes a broken record with a green check. A typo in the target class does the same.` },
        { title: 'Prefer: count what you checked', alone: true, kind: 'Prefer', drop: 'nofo', add: 'f3 rep2', code: 'miss', focus: '6', state: 'f3:new led:found rep2:row0:row1',
          body: `Load the class hierarchy with the data, fail the build when a shape has no focus nodes, and keep one bad record per shape as a test.\n\nThe shapes above use the 2017 Recommendation. SHACL 1.2 Core is still a W3C Working Draft, dated 17 December 2026.`,
          facts: { title: 'Which tool says what', rows: [['RDFS, OWL', 'what else is true?', 'infer'], ['SHACL', 'is this acceptable?', 'validate', true], ['sh:Warning', 'softer severity', 'report']], note: 'Any result makes conforms false, including a warning, in the 2017 version.' } },
      ],
      quiz: { q: 'Your nightly SHACL job has reported `conforms true` for months, yet users find services without owners. What do you check first?', options: ['Whether the shape selects any focus nodes', 'Whether the reasoner is an OWL 2 EL one', 'Whether the report uses the right prefix', 'Whether owners are declared as disjoint'], answer: 0, why: 'A shape that targets nothing always conforms. A wrong class name or a missing subclass triple is the usual cause, so log the focus node count.' },
      sources: [['DCAT-AP 3.0: validation with SHACL', 'https://semiceu.github.io/DCAT-AP/releases/3.0.0/'], ['SHACL (W3C Recommendation, 2017)', 'https://www.w3.org/TR/shacl/'], ['SHACL 1.2 Core (Working Draft)', 'https://www.w3.org/TR/shacl12-core/'], ['Neo4j: a report is not a transactional gate', 'https://neo4j.com/blog/developer/neo4j-graph-type-a-pragmatic-comparison-with-the-rdf-shacl-world/']],
    },

    {
      slug: 'owl-profiles', title: 'OWL Profiles',
      real: { name: 'Statoil: four days for one new query', text: `Geologists at the oil company Statoil needed data from a database with about 3,000 tables. They could not write the SQL, so IT staff did, and a new access point took about four days on average. The Optique project put an ontology on top and left the data in place. Its query rewriting needs OWL 2 QL.`,
        source: ['Semantic access to data in Statoil (PDF)', 'https://openaccess.city.ac.uk/22959/1/main-JWS-16-Statoil.pdf'] },
      code: {
        el: { title: 'Large hierarchies', tab: 'EL', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.energy.example/ont#>

ex:PumpFault owl:equivalentClass [
  owl:intersectionOf ( ex:Fault
    [ a owl:Restriction ;
      owl:onProperty     ex:locatedIn ;
      owl:someValuesFrom ex:Pump ] ) ;
  a owl:Class ] .` },
        ql: { title: 'Rewrite to SQL', tab: 'QL', lang: 'sql', src: `
-- ontology:  ExplorationWell subClassOf Well
--            ProductionWell  subClassOf Well
-- question:  all wells

SELECT id FROM exploration_well
UNION
SELECT id FROM production_well` },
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
        q1: edge('q', 'rw', 'all wells'), q2: edge('ont', 'rw', 'axioms'), q3: edge('rw', 'dbs', 'UNION'),
        x: node(-230, 90, 'seal-4'), y: node(-20, 0, 'pump-2'), z: node(190, -90, 'platform-A'),
        p1: edge('x', 'y', 'partOf'), p2: edge('y', 'z', 'partOf'), p3: edge('x', 'z', 'partOf', { dash: true, bend: 75 }),
        inv: edge('root', 'c1', 'inverseOf', { bend: 45 }), eng: node(-190, 60, 'EL reasoner'), ax: panel(130, -40, 'your ontology', ['PumpFault = Fault and ...', 'SealLeak subClassOf ...', 'locatedIn inverseOf ...'], { w: 200 }), rd: edge('ax', 'eng', 'reads'),
      },
      around: `
        root: <MotorFault, <SensorFault, <PipeFault
        c1: <BearingWear, <ShaftCrack
        c2: <ActuatorFault, <SeatErosion
        g1: <GasketLeak, <O-ringLeak
        g3: <JammedByDebris
        MotorFault: <WindingShort, <BearingWear
        SensorFault: <SensorDrift
        PipeFault: <PipeCorrosion
        x: <spring-4
        y: <motor-2, <impeller-2, <bearing-9
        z: <pump-3, <valve-8, <separator-1
        motor-2: <winding-6
        pump-3: <impeller-3, <seal-5
        valve-8: <actuator-8`,
      steps: [
        { title: 'Full OWL is expensive', kind: 'Problem', add: 'full', code: 'el', focus: '5-10', state: 'full:active',
          tags: [['full', 'consistency: N2EXPTIME-complete', { dy: -40, tone: 'bad' }]],
          body: `A geologist waits for an answer, and your ontology sits in the middle. Will the reasoner finish?\n\nOWL 2 DL is the full language that can still be decided by an algorithm. Decidable does not mean quick. In the worst case, checking consistency is harder than exponential time. Real ontologies often behave better than that, but you cannot promise it to an SRE.` },
        { title: 'Three smaller languages', kind: 'Concept', add: 'el ql rl', code: 'el', state: 'el:active ql:active rl:active full:out',
          body: `A **profile** is a restricted version of OWL. You give up some kinds of axiom and get a cost guarantee in return. The W3C defines three: EL, QL and RL.\n\nThey are restricted in different directions. None is simply a smaller copy of another.` },
        { title: 'EL: very large class trees', kind: 'Profile', drop: 'full el ql rl', add: 'root c1 c2 g1 g2 g3 r1 r2 r3 r4 r5', code: 'el', focus: '5-9', state: 'r1:new r2:new root:active c1:found c2:found',
          body: `Use EL when the **ontology itself** is huge. Picture this fault tree growing to 100,000 classes. The reasoner places each defined class in the tree, in polynomial time. EL is expressive enough for SNOMED CT, a very large medical terminology.\n\nYou lose inverses, "only" restrictions, negation, cardinality and functional object properties.` },
        { title: 'QL: huge data, left in place', kind: 'Profile', drop: 'root c1 c2 g1 g2 g3', add: 'q rw ont dbs q1 q2 q3', code: 'ql', focus: '5-7', state: 'q1:hot q2:hot q3:hot dbs:found', run: 'q rw dbs',
          body: `Use QL when the **data** is huge and already sits in SQL, as at Statoil. The geologist asks for all wells. The query is rewritten with the axioms, then the database runs plain SQL. No triples are copied. The tables here are simplified.\n\nThe price is a tightly limited language: no transitive properties, no property chains, no \`sameAs\`.` },
        { title: 'RL: rules over a triple store', near: 'x y z', kind: 'Profile', drop: 'q rw ont dbs', add: 'x y z p1 p2 p3', code: 'rl', focus: '1-3', state: 'p1:hot p2:hot p3:new', run: 'x y z',
          body: `Use RL when you want useful inference over instance data with a rule engine. A leaking seal is part of a pump, so it is part of the platform, and so is every small part here. It keeps transitivity, inverses and \`sameAs\`.\n\nIt will not invent things. An axiom that says "every pump has some owner" cannot create an unnamed owner in RL, so that form is not allowed.` },
        { title: 'Avoid: drifting out of profile', kind: 'Avoid', drop: 'x y z', add: 'ax eng rd', code: 'mix', focus: '3,5', state: 'ax:row2 eng:found',
          tags: [['eng', 'no guarantee now', { dy: 72, tone: 'bad' }]],
          body: `Someone adds one inverse to an EL ontology. The file is still valid OWL, but it is no longer EL.\n\nThe guarantee is gone, and a reasoner built for EL may not act on that axiom. A pump fault that is missing from the list looks the same as no fault. Check the profile in CI.` },
        { title: 'Pick by what is large', kind: 'Rule of thumb', drop: 'ax eng', add: 'full el ql rl', code: 'rl', state: 'rl:found el:active ql:active',
          body: `Ask which part grows: the classes, the rows, or the rules you want applied to them.\n\nFor a new project on a triplestore, start with RDFS plus a few RL features. Confirm in the product documentation exactly which rules your store runs.`,
          facts: { title: 'Which profile?', rows: [['EL', 'many classes', 'classify'], ['QL', 'many rows, in SQL', 'rewrite'], ['RL', 'triples and rules', 'default', true], ['Full DL', 'small, high value', 'offline']] } },
      ],
      quiz: { q: 'Ten billion sensor rows sit in a warehouse. You want queries to respect a small class hierarchy without copying data. Which profile?', options: ['OWL 2 EL', 'OWL 2 QL', 'OWL 2 RL', 'Full OWL 2 DL'], answer: 1, why: 'QL is designed so queries can be rewritten into SQL and answered by the database. EL targets large ontologies, and RL usually works on triples in a store.' },
      sources: [['OWL 2 Profiles', 'https://www.w3.org/TR/owl2-profiles/'], ['OWL 2 Primer', 'https://www.w3.org/TR/owl2-primer/']],
    },

    {
      slug: 'vocabularies-with-skos', title: 'Vocabularies with SKOS',
      real: { name: 'AGROVOC: one crop, many names', text: `The FAO, the UN food agency, needs farming documents to be found across languages. The same crop is "maize" in English and "maïs" in French. Its AGROVOC vocabulary gives each topic one concept with all its names: more than 41,000 concepts and 1.2 million terms in up to 42 languages.`,
        source: ['FAO: about AGROVOC', 'https://www.fao.org/agrovoc/about'] },
      code: {
        skos: { title: 'One topic', tab: 'SKOS', lang: 'turtle', tone: 'good', src: `
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX dct:  <http://purl.org/dc/terms/>
PREFIX a:    <http://aims.fao.org/aos/agrovoc/>
PREFIX d:    <https://id.library.example/data/>

a:c_12332 a skos:Concept ;
  skos:prefLabel "maize"@en , "maïs"@fr ;
  skos:altLabel  "corn (maize)"@en ;
  skos:broader   a:c_1474 ;     # cereals
  skos:inScheme  <http://aims.fao.org/aos/agrovoc> .
d:report-12 dct:subject a:c_12332 .` },
        cls: { title: 'As types', tab: 'Classes', lang: 'turtle', tone: 'bad', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX ex:   <https://id.library.example/ont#>
PREFIX d:    <https://id.library.example/data/>

ex:Maize    rdfs:subClassOf ex:Cereal .
d:report-12 a ex:Maize .
# concluded: report-12 is a Cereal` },
        query: { title: 'Expand', tab: 'Query', lang: 'sparql', src: `
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX dct:  <http://purl.org/dc/terms/>
PREFIX a:    <http://aims.fao.org/aos/agrovoc/>

SELECT ?doc WHERE {
  ?doc dct:subject ?topic .
  ?topic skos:broader* a:c_3346 .   # grain
}` },
        map: { title: 'Map', tab: 'Map', lang: 'turtle', src: `
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX a:    <http://aims.fao.org/aos/agrovoc/>
PREFIX dbr:  <http://dbpedia.org/resource/>

a:c_12332 skos:exactMatch <http://eurovoc.europa.eu/1744> .
a:c_12332 skos:closeMatch dbr:Maize .
# owl:sameAs here would merge the records` },
      },
      scene: {
        d1: node(-240, 120, 'report-12'), d2: node(40, 175, 'field-trial-3'), d3: node(240, 120, 'seed-list-8'),
        s1: panel(-240, -20, 'tag', ['corn'], { w: 90 }), s2: panel(0, 10, 'tag', ['maize'], { w: 110 }), s3: panel(240, -20, 'tag', ['maïs'], { w: 110 }),
        k: node(40, 30, 'maize', { badge: 'Concept' }), lab: panel(215, -30, 'labels', ['pref en: maize', 'pref fr: maïs', 'alt: corn (maize)'], { w: 145 }),
        a1: edge('d1', 'k', 'subject'), a2: edge('d2', 'k', 'subject'), a3: edge('d3', 'k', 'subject'),
        cont: node(-125, -80, 'cereals'), comp: node(-285, -185, 'grain'), b1: edge('k', 'cont', 'broader'), b2: edge('cont', 'comp', 'broader'),
        kc: node(0, 40, 'Maize', { badge: 'class' }), cc: node(200, -130, 'Cereal', { badge: 'class' }), sc: edge('kc', 'cc', 'subClassOf'), ty: edge('d1', 'kc', 'a'), wr: edge('d1', 'cc', 'a', { dash: true, bend: -110 }),
        vk: node(210, 90, 'maize', { badge: 'EuroVoc' }), vd: node(170, -70, 'Maize', { badge: 'DBpedia' }),
        x1: edge('k', 'vk', 'exactMatch'), x2: edge('k', 'vd', 'closeMatch'),
      },
      around: `
        cont: <wheat, <rice, <barley, <sorghum, <oats, <rye, <millets
        d1: drought, irrigation, Kenya
        d2: fertilizers, drought, soil fertility
        d3: seed storage, seed quality
        irrigation: <report-15, <report-21
        drought: <report-21
        soil fertility: <report-30, <fertilizers
        seed storage: <leaflet-6
        Kenya: <report-30`,
      steps: [
        { title: 'Free-text tags drift', alone: true, kind: 'Problem', add: 'd1 d2 d3 s1 s2 s3', code: 'skos', focus: '7-8', state: 's1:row0 s2:row0 s3:row0',
          tags: [['s2', 'one crop, three tags', { dy: -30, tone: 'bad' }]],
          body: `Three documents about the same crop carry three tags. A researcher who filters on "maize" finds one of them, and plans a field trial without the other two.\n\nMore tags make it worse, and so does an LLM that invents its own. You need one identifier for the topic, with all its names attached. The documents are invented. The concepts are from AGROVOC.` },
        { title: 'One concept, many labels', kind: 'Prefer', drop: 's1 s2 s3', add: 'k lab a1 a2 a3', code: 'skos', focus: '6-8,11', state: 'a1:new a2:new a3:new k:found lab:row0:row1:row2',
          body: `SKOS is the W3C vocabulary for glossaries, taxonomies and thesauri. A topic is a **concept** with an identifier.\n\nIt has one preferred label per language and any number of alternatives. Documents link to the concept, so a new name or language touches no document.` },
        { title: 'Broader points upward', kind: 'Concept', drop: 'lab d3', add: 'cont comp b1 b2', code: 'skos', focus: '9', state: 'b1:new b2:new cont:active comp:active',
          body: `\`broader\` arranges concepts into a hierarchy. Read it as "has broader concept", so the arrow runs from the specific topic to the general one.\n\nMany teams load it backwards. Check one pair by hand before you import ten thousand.` },
        { title: 'Expand a search by hierarchy', near: 'cont', kind: 'In practice', code: 'query', focus: '6-7', state: 'comp:found b2:hot b1:hot a1:hot a2:hot d1:found d2:found', run: 'comp cont k d1',
          body: `Someone asks about _grain_. No document has that tag, but both sit two levels below it. Expand the topic first, through maize, wheat, rice and the rest, then search.\n\nSKOS does **not** declare \`broader\` transitive, so ask for the whole chain. The \`*\` means zero or more steps.` },
        { title: 'Avoid: topics as classes', alone: true, kind: 'Avoid', drop: 'k cont comp d2', add: 'kc cc sc ty wr', code: 'cls', focus: '5-7', state: 'wr:new d1:found ty:hot sc:hot',
          tags: [['d1', 'a report is a cereal?', { dy: 72, tone: 'bad' }]],
          body: `If topics become classes, tagging a document means giving it a type. The reasoner then concludes that the report **is** a cereal.\n\nA topic hierarchy says what a text is about. A class hierarchy says what a thing is. Many topic trees also mix parts, places and themes.` },
        { title: 'Map, do not merge', alone: true, kind: 'Prefer', drop: 'd1 kc cc', add: 'k cont b1 vk vd x1 x2', move: { k: [-120, 100], cont: [-200, -50] }, code: 'map', focus: '5-7', state: 'x1:new x2:new',
          body: `The EU's EuroVoc and DBpedia have their own entries for maize. AGROVOC links to both with mapping properties: \`exactMatch\` for the same idea, \`closeMatch\` for a near fit. One search can then reach EU documents too.\n\nAvoid \`owl:sameAs\`. It says both are one resource, so each gets the other's labels, dates and notes. \`exactMatch\` also chains, so use it sparingly.` },
        { title: 'Start here, not with OWL', alone: true, kind: 'Rule of thumb', code: 'skos', state: 'k:found cont:active b1:hot',
          body: `For tagging, search, navigation and RAG query expansion, SKOS is often all you need. Domain experts can maintain it without learning logic.\n\nMove to OWL classes when you need to reason about the things themselves, and let the two link to each other.`,
          facts: { title: 'SKOS or classes?', rows: [['What is this about?', 'documents, tags', 'SKOS', true], ['What is this?', 'fields, harvests', 'classes'], ['Same idea elsewhere', 'other vocabularies', 'exactMatch'], ['Same real thing', 'one resource', 'sameAs']] } },
      ],
      quiz: { q: 'You import a list of 4,000 product topics from a wiki to improve retrieval. "Braking" sits under "Trucks". How do you model that link?', options: ['Braking owl:sameAs Trucks', 'Braking rdfs:subClassOf Trucks', 'Braking a Trucks', 'Braking skos:broader Trucks'], answer: 3, why: 'Braking is a narrower topic, not a kind of truck. With subClassOf, anything typed as Braking would be inferred to be a truck.' },
      sources: [['SKOS Primer', 'https://www.w3.org/TR/skos-primer/'], ['SKOS Reference', 'https://www.w3.org/TR/skos-reference/']],
    },
  ],
};
