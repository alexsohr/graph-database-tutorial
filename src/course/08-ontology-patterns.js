import { node, edge, slab, panel } from '../scene.js';

export default {
  id: 'ontology-design', title: 'Ontology Design', lessons: [
    {
      slug: 'competency-questions', title: 'Competency Questions',
      real: { name: 'The EU eProcurement Ontology', text: `Citizens and journalists want to see how public bodies spend money across Europe: who won a contract, for how much, and on what criteria. The answers are spread over many data sources. So the EU Publications Office and a working group write such questions down, then turn them into SPARQL queries that test their ontology.`,
        source: ['EU ePO: examples of competency questions', 'https://docs.ted.europa.eu/EPO/2.0.0/competency-questions.html'] },
      code: {
        cq: { title: 'The questions', tab: 'Questions', lang: 'text', src: `
CQ1  Who won the contract C, and for
     how much?
CQ2  Which public buyer awarded it?
CQ3  How many companies made an offer?
CQ4  Which criteria decided the award?

Out of scope: payments, staff, politics` },
        test: { title: 'CQ3 as a test', tab: 'Test', lang: 'sparql', src: `
PREFIX ex: <https://id.tenders.example/ont#>
PREFIX d:  <https://id.tenders.example/data/>

SELECT (COUNT(DISTINCT ?bidder) AS ?bidders)
WHERE {
  d:contract-88 ex:coversLot ?lot .
  ?lot    ex:receivedTender ?tender .
  ?tender ex:submittedBy    ?bidder .
}
# expected on the test data: 1` },
      },
      scene: {
        src: panel(-230, 0, 'Notice export', ['notice_no', 'form_type_cd', 'region_cd', 'lang_cd', 'sent_dt', '... 140 more'], { w: 130 }),
        x1: node(-20, -120, 'Region'), x2: node(140, -150, 'FormType'), x3: node(260, -30, 'SendDate'), x4: node(20, 20, 'Notice'), x5: node(180, 110, 'Address'), x6: node(-20, 150, 'Language'),
        q: panel(-215, -60, 'Questions', ['1 who won, how much?', '2 which buyer?', '3 how many bidders?', '4 which criteria?'], { w: 170 }),
        w1: node(-240, -90, 'Journalist'), w2: node(240, -90, 'Auditor'), w3: node(0, 150, 'Policy analyst'), k1: edge('w1', 'q', 'asks 1, 3'), k2: edge('w2', 'q', 'asks 2'), k3: edge('w3', 'q', 'asks 4'),
        comp: node(20, -130, 'Company'), svc: node(150, -20, 'Contract'), cust: node(290, -130, 'Buyer'), team: node(20, 90, 'Lot'), chg: node(290, 90, 'Criterion'),
        e1: edge('svc', 'comp', 'awardedTo'), e2: edge('cust', 'svc', 'awards'), e3: edge('svc', 'team', 'coversLot'), e4: edge('chg', 'svc', 'decided'),
        rota: node(-140, 150, 'Tender'), ana: node(-300, 90, 'Bidder'), e5: edge('team', 'rota', 'receivedTender'), e6: edge('rota', 'ana', 'submittedBy'),
      },
      around: `
        x1: RegionLevel, Country, PostalCode, TimeZone
        x2: FormVersion, FormField, FormStatus
        x3: TimeZone, ReceiptDate, PrintDate
        x4: NoticeNumber, NoticeStatus, PageCount, Attachment, FormVersion
        x5: Street, Town, PostalCode, FaxNumber
        x6: LanguageCode, Translation, Alphabet
        Town: Country
        Attachment: FileType, FileSize
        Translation: Attachment
        NoticeStatus: StatusCode`,
      steps: [
        { title: 'Avoid: start from the source', kind: 'Avoid', add: 'src x1 x2 x3 x4 x5 x6', code: 'cq', state: 'src:row1:row2:row3:row4',
          tags: [['x4', 'who is this for?', { dy: 74, tone: 'bad' }]],
          body: `Picture a team that turns its export of tender notices into an ontology, one class per column group. After three months it has 90 classes, and these are only some of them.\n\nThen a journalist asks how many companies competed for a contract, and the model cannot say. It copied how one system stores data, and nobody had written down what it was for.` },
        { title: 'Prefer: write the questions first', kind: 'Prefer', drop: 'src x1 x2 x3 x4 x5 x6', add: 'q w1 w2 w3 k1 k2 k3', move: { q: [0, -10] }, code: 'cq', focus: '1-5,7', state: 'q:row0:row1:row2:row3',
          body: `**Competency questions** are the questions the finished ontology must be able to answer. Collect them from the people who will use it, in their words.\n\nAsk journalists, auditors and analysts, not modellers. A short list is enough to start. Write down what is out of scope too.` },
        { title: 'Nouns and verbs become the model', kind: 'Method', drop: 'w1 w2 w3', add: 'comp svc cust e1 e2', move: { q: [-215, -60] }, code: 'cq', focus: '1-3', state: 'q:row0:row1 e1:new e2:new comp:active svc:active cust:active',
          body: `Read each question and mark the words. Nouns suggest classes: _contract_, _company_, _buyer_. Verbs suggest properties: _awarded to_, _awards_.\n\nQuestions 1 and 2 need three classes, two properties and a plain value for the amount. Add nothing else yet.` },
        { title: 'Grow it question by question', kind: 'Method', add: 'team chg e3 e4', code: 'cq', focus: '4-5', state: 'q:row2:row3 e3:new e4:new team:active chg:active',
          body: `Questions 3 and 4 add lots, the parts a contract is divided into, and award criteria. You start from the central concepts and work outward, both to more general and to more specific ones. This is usually easier than starting at "Thing" or at the smallest detail.` },
        { title: 'Turn each question into a test', kind: 'Test', code: 'test', focus: '6-8', state: 'q:row2 svc:found team:found e3:hot chg:out cust:out comp:out e1:out e2:out e4:out', run: 'svc team',
          tags: [['team', 'path ends here', { dy: 72, tone: 'bad' }]],
          body: `Write every question as a query with sample data and an expected answer, **before** you add the terms it needs. Question 3 fails: the model knows the lot, but not who made an offer. A contract with a single bidder would go unseen.\n\nThat is the point. A test run found the gap before a journalist did.` },
        { title: 'Fix the gap, keep the test', kind: 'Fix', add: 'rota ana e5 e6', code: 'test', focus: '7-8,10', state: 'e3:hot e5:new e6:new ana:found q:row2', run: 'svc team rota ana',
          body: `Add tenders and the bidders behind them, and the test passes: one bidder. The EU project measures the share of such contracts, because more bidders give buyers more choice.\n\nRun all the tests in CI, so a later refactor cannot remove an answer unnoticed. They can also score an LLM agent that writes queries.`,
          note: ['Two kinds of test', 'A plain SPARQL test sees only stored facts. If an answer depends on inference, run the reasoner first, and also test that the ontology is still consistent.'] },
        { title: 'Use questions to say no', kind: 'Rule of thumb', code: 'cq', focus: '7', state: 'svc:active comp:active cust:active team:active chg:active rota:active ana:active',
          body: `When somebody proposes a class, such as \`Language\`, ask which question needs it. If none does, leave it out or add the question first.\n\nThe method is weaker for vocabularies published to unknown users. There you cover the common concepts and keep the rules light.`,
          facts: { title: 'Good competency questions', rows: [['Real', 'someone asks it today', 'yes'], ['Testable', 'has a known answer', 'yes'], ['Hard', 'needs two or more links', 'some'], ['"Tell me about X"', 'too vague to test', 'rewrite', true]] } },
      ],
      quiz: { q: 'A stakeholder wants a `FormType` class added "because the data is there". What is the best reply?', options: ['Add it now, storage is cheap', 'Add it as a subclass of Contract', 'Ask which question it helps to answer', 'Refuse, the ontology is finished'], answer: 2, why: 'A concrete question decides both whether the class belongs and how it should be shaped. "The data exists" tells you neither, and each unused class still has to be maintained.' },
      sources: [['EU ePO 2.0.0 report: the single bidder indicator', 'https://docs.ted.europa.eu/EPO/2.0.0/Report-v2.0.0.html'], ['EU ePO: transparency and monitoring use case', 'https://docs.ted.europa.eu/EPO/2.0.0/use-case1-transparency-and-monitoring.html'], ['Ontology Development 101', 'https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html'], ['Test-driven development for ontologies', 'https://arxiv.org/abs/1812.06015'], ['Palantir: validating an ontology with real questions', 'https://www.palantir.com/docs/foundry/ontology/ontology-design-validation']],
    },

    {
      slug: 'reuse-before-you-invent', title: 'Reuse Before You Invent',
      real: { name: 'Data.gov and the W3C DCAT standard', text: `Data.gov lists datasets from many US agencies but does not hold the files. It collects a description that each agency publishes, and does not correct it. That only works if all agencies use the same terms. The new US schema, DCAT-US 3.0, is a profile of the W3C vocabulary DCAT, so international catalogs can read it too.`,
        source: ['Data.gov: DCAT-US Schema v3.0', 'https://resources.data.gov/resources/dcat-us3/'] },
      code: {
        bad: { title: 'Private copies', tab: 'Bad', lang: 'turtle', tone: 'bad', src: `
PREFIX ex: <https://id.air.example/ont#>
PREFIX d:  <https://id.air.example/data/>

d:air-7 a ex:DataFile ;
  ex:topic        d:environment ;
  ex:madeFrom     d:sensors-3 ;
  ex:madeByOffice d:air-office .` },
        good: { title: 'Shared terms', tab: 'Good', lang: 'turtle', tone: 'good', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX dcat: <http://www.w3.org/ns/dcat#>
PREFIX dct:  <http://purl.org/dc/terms/>
PREFIX ex:   <https://id.air.example/ont#>
PREFIX d:    <https://id.air.example/data/>

ex:AirDataset rdfs:subClassOf dcat:Dataset .
d:air-7 a ex:AirDataset ;
  dcat:theme     d:environment ;
  dct:source     d:sensors-3 ;
  dct:publisher  d:air-office ;
  ex:stationCount 42 .` },
        hijack: { title: 'Hijacking', tab: 'Hijack', lang: 'turtle', tone: 'bad', src: `
# same prefixes
# dcat: is not ours, and has no such term
d:air-7 dcat:stationCount 42 .

# this changes a shared term in your store
dcat:Dataset rdfs:subClassOf ex:DataFile .` },
      },
      scene: {
        rb: node(-60, 20, 'air-7'), k8: node(-250, -100, 'environment'), pm: node(-230, 140, 'sensors-3'), sre: node(150, 120, 'air-office'),
        b1: edge('rb', 'k8', 'ex:topic'), b2: edge('rb', 'pm', 'ex:madeFrom'), b3: edge('rb', 'sre', 'ex:madeByOffice'),
        g1: edge('rb', 'k8', 'dcat:theme'), g2: edge('rb', 'pm', 'dct:source'), g3: edge('rb', 'sre', 'dct:publisher'),
        tool: node(190, -110, 'National portal'), t1: edge('tool', 'rb', 'reads'),
        std: panel(-200, -30, 'Already defined', ['PROV-O: who made what', 'ORG: teams, posts, roles', 'SKOS: topics and labels', 'DCAT: datasets, catalogs', 'Dublin Core: title, date'], { w: 200 }),
        yours: panel(150, -60, 'Only yours', ['AirDataset', 'stationCount', 'sensor calibration'], { w: 150 }), app: node(150, 110, 'Your ontology'), u1: edge('app', 'std', 'refers to'), u2: edge('app', 'yours', 'defines'),
        sev: node(-60, -140, '42'), h1: edge('rb', 'sev', 'dcat:stationCount'), h2: edge('rb', 'sev', 'ex:stationCount'),
        i1: node(75, -5, 'Sensor'), i2: node(185, -50, 'Deployment'), i3: node(210, 45, 'System'), mine: node(-190, 20, 'Your ontology'), imp: edge('mine', 'i1', 'owl:imports'), im2: edge('mine', 'i1', 'owl:imports'), repo: panel(130, 115, 'In your repository', ['only the classes used', 'version pinned', 'license noted'], { w: 180 }),
      },
      around: `
        i1: Observation, Stimulus, ObservableProperty, Platform
        i2: Platform
        i3: Platform, Procedure, <Actuator, <Sampler
        Observation: Result, FeatureOfInterest, ObservableProperty, Procedure
        Procedure: Input, Output
        Actuator: Actuation, ActuatableProperty
        Actuation: Result
        Sampler: Sampling
        Sampling: Sample
        Sample: FeatureOfInterest
        ObservableProperty: Property
        ActuatableProperty: Property`,
      steps: [
        { title: 'Avoid: private words for all of it', kind: 'Avoid', add: 'rb k8 pm sre b1 b2 b3 tool t1', code: 'bad', focus: '4-7', state: 'b1:hot b2:hot b3:hot t1:out tool:out',
          tags: [['tool', 'cannot read ex: terms', { dy: -46, tone: 'bad' }]],
          body: `Say your office publishes air quality data. It invents its own terms for topic, source and publisher. The model works until a national portal comes to read it. The portal understands DCAT, the W3C vocabulary for data catalogs.\n\nSo your dataset is missing from the search, or someone must write a mapping for ideas that were standardised years ago.` },
        { title: 'Look at what exists', kind: 'Method', drop: 'rb k8 pm sre tool b1 b2 b3', add: 'std yours app u1 u2', code: 'good', focus: '1-3', state: 'std:row0:row1:row2:row3:row4 u1:new',
          body: `General ideas are mostly covered: datasets, publishers, provenance, topics, document metadata.\n\nSearch before you define. What remains is the part only your office knows, such as how many sensor stations stand behind a dataset. That is where modelling time is well spent.` },
        { title: 'Prefer: refer, then extend', kind: 'Prefer', drop: 'std yours app', add: 'rb k8 pm sre g1 g2 g3 tool t1 sev h2', code: 'good', focus: '7-12', state: 'g1:new g2:new g3:new h2:new tool:found t1:hot', run: 'tool rb pm',
          body: `Use the shared term where the meaning fits. Put your own terms in **your own namespace**, the web address prefix you control, and connect them with \`subClassOf\`.\n\nThe portal now reads theme, source and publisher with no mapping. \`AirDataset\` and \`stationCount\` stay yours.` },
        { title: 'Avoid: adding to their namespace', kind: 'Avoid', drop: 'h2 tool', add: 'h1', code: 'hijack', focus: '3,6', state: 'h1:hot sev:found g1:out g2:out g3:out',
          tags: [['sev', 'not in DCAT', { dx: 110, dy: 10, tone: 'bad' }]],
          body: `\`dcat:stationCount\` looks official, but DCAT defines no such term. Anyone who looks it up finds nothing.\n\nChanging a shared class is worse. Line 6 makes every DCAT dataset in your store one of your data files. Define new terms only in a namespace you control.` },
        { title: 'Avoid: importing everything', near: 'i1 i2 i3', kind: 'Avoid', drop: 'rb k8 pm sre sev', add: 'i1 i2 i3 mine imp', code: 'good', state: 'imp:hot i1:active i2:active i3:active mine:found',
          tags: [['i2', 'all its axioms come too', { dy: -70, tone: 'bad' }]],
          body: `Now you want one more shared class, \`Sensor\`. \`owl:imports\` brings in the whole sensor ontology, and everything **that** imports. You wanted one class and got everything drawn here, with every axiom behind it, plus slower reasoning.\n\nReferring to a term's address does not import anything. Often that is enough.` },
        { title: 'Import on purpose', alone: true, kind: 'Prefer', drop: 'i2 i3 imp', add: 'im2 repo', move: { i1: [130, -40] }, code: 'good', focus: '7', state: 'im2:new i1:found mine:active repo:row0:row1:row2',
          tags: [['i1', 'pinned extract', { dy: 74, tone: 'good' }]],
          body: `If you need the axioms, extract the few you use, pin the version and keep a copy in your repository. Treat it like any third-party dependency.\n\nWhen meanings only roughly match, choose the weaker link. \`subClassOf\` claims less than \`equivalentClass\`.` },
        { title: 'Is this vocabulary worth using?', alone: true, kind: 'Rule of thumb', code: 'good', state: 'i1:active mine:active', run: 'mine i1',
          body: `Reuse has a price. You accept definitions you did not write, and a term used against its definition misleads more than a private one. A portal would show your sensor supplier as the publisher, and people would call the wrong office.\n\nRead the definition, not only the name. If it does not fit, define your own and document why.`,
          facts: { title: 'Check before you adopt', rows: [['Definition fits', 'read the text', 'must'], ['Address resolves', 'stable, documented', 'must'], ['License stated', 'you may use it', 'must'], ['Few axioms', 'light commitment', 'better', true]] } },
      ],
      quiz: { q: 'Your DCAT data has `dct:publisher`, but you also need a sensor calibration date that DCAT does not cover. What do you do?', options: ['Define dcat:calibratedOn in your file', 'Define ex:calibratedOn in your namespace', 'Fork DCAT under a new namespace', 'Store the date in an rdfs:comment'], answer: 1, why: 'Reuse what fits and extend in a namespace you control. A term invented under dcat: cannot be looked up and may clash with the real vocabulary later.' },
      sources: [['Data.gov: how the harvest works', 'https://resources.data.gov/resources/data-gov-open-data-howto/'], ['W3C DCAT 3', 'https://www.w3.org/TR/vocab-dcat-3/'], ['W3C Data on the Web: reuse vocabularies', 'https://www.w3.org/TR/dwbp/#dataVocabularies'], ['PROV-O', 'https://www.w3.org/TR/prov-o/'], ['OOPS! pitfall catalogue (P40)', 'https://oops.linkeddata.es/catalogue.jsp']],
    },

    {
      slug: 'n-ary-relations', title: 'N-ary Relations',
      real: { name: 'WHO alert 115: the wrong route', text: `Vincristine is a cancer drug that must go into a vein. Given into the spine, it can kill. Many patients also get another drug by the spinal route. In 2007 WHO counted 55 reported mix-ups since 1968. In one fatal case, the route was not written on the solutions. Drug and route must stay together.`,
        source: ['WHO: Alert No. 115, vincristine (PDF)', 'https://cdn.who.int/media/docs/default-source/pvg/drug-alerts/da115---alert_115_vincristine.pdf'] },
      code: {
        bad: { title: 'Flat', tab: 'Bad', lang: 'turtle', tone: 'bad', src: `
PREFIX ex: <https://id.hospital.example/ont#>
PREFIX d:  <https://id.hospital.example/data/>

d:patient-7
  ex:receives d:vincristine , d:methotrexate ;
  ex:byRoute  d:intravenous , d:spinal ;
  ex:doseMg   2 , 12 .` },
        good: { title: 'Order', tab: 'Good', lang: 'turtle', tone: 'good', src: `
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
PREFIX ex:  <https://id.hospital.example/ont#>
PREFIX d:   <https://id.hospital.example/data/>

d:order-1 a ex:DrugOrder ;
  ex:patient  d:patient-7 ;
  ex:drug     d:vincristine ;
  ex:route    d:intravenous ;
  ex:doseMg   2 ;
  ex:dueOn    "2026-03-01"^^xsd:date .` },
        shape: { title: 'Shape', tab: 'Shape', lang: 'turtle', src: `
PREFIX sh: <http://www.w3.org/ns/shacl#>
# plus the same prefixes
ex:DrugOrderShape a sh:NodeShape ;
  sh:targetClass ex:DrugOrder ;
  sh:property
    [ sh:path ex:drug ;
      sh:minCount 1 ; sh:maxCount 1 ] ,
    [ sh:path ex:route ;
      sh:minCount 1 ; sh:maxCount 1 ] .` },
        short: { title: 'Derive', tab: 'Rule', lang: 'sparql', src: `
PREFIX ex: <https://id.hospital.example/ont#>

CONSTRUCT { ?patient ex:receives ?drug }
WHERE {
  ?order a ex:DrugOrder ;
    ex:patient ?patient ;
    ex:drug    ?drug .
}` },
      },
      scene: {
        ac: node(-240, 0, 'patient-7'), c7: node(130, -120, 'vincristine'), s1: edge('ac', 'c7', 'receives'),
        c9: node(250, 0, 'methotrexate'), pa: node(130, 110, 'intravenous'), pb: node(-60, 160, 'spinal'),
        s2: edge('ac', 'c9', 'receives'), s3: edge('ac', 'pa', 'byRoute'), s4: edge('ac', 'pb', 'byRoute'), pr: panel(-240, -125, 'patient-7', ['doseMg 2, 12'], { w: 130 }),
        sa: node(-50, -70, 'order-1', { badge: 'DrugOrder' }), sb: node(-50, 80, 'order-2', { badge: 'DrugOrder' }),
        g1: edge('sa', 'ac', 'patient'), g2: edge('sa', 'c7', 'drug'), pa2: node(250, -30, 'intravenous'), g3: edge('sa', 'pa2', 'route'),
        c92: node(150, 75, 'methotrexate'), pb2: node(130, 185, 'spinal'),
        h1: edge('sb', 'ac', 'patient'), h2: edge('sb', 'c92', 'drug'), h3: edge('sb', 'pb2', 'route'),
        p1: panel(-240, -125, 'order-1', ['2 mg, due 1 March'], { w: 150 }), p2: panel(-215, 160, 'order-2', ['12 mg, due 8 March'], { w: 150 }),
        sc: edge('ac', 'c7', 'receives', { dash: true, bend: 150 }),
      },
      around: `
        c7: <order-14, <order-21, <order-33, <order-38, <order-52
        pa2: <order-33, <order-52, <order-40
        order-14: patient-9
        order-21: patient-12
        order-33: patient-15
        order-38: patient-9
        order-52: patient-20
        patient-12: <order-40
        order-40: cisplatin
        ac: Ward 4, <order-61
        order-61: ondansetron
        patient-9: Ward 4
        patient-20: Ward 6
        patient-15: Ward 6`,
      steps: [
        { title: 'A property joins two things', alone: true, kind: 'Concept', add: 'ac c7 s1', code: 'bad', focus: '4-5', state: 's1:new',
          body: `Patient 7 receives vincristine. One fact, two participants. RDF properties always link exactly two things, so this fits.\n\nThen the nurse at the bedside asks: by which route, what dose, on which day? The fact now has five parts. That is an **n-ary relation**. The patient and the orders here are made up.` },
        { title: 'Avoid: spread it over the patient', alone: true, kind: 'Avoid', add: 'c9 pa pb s2 s3 s4 pr', code: 'bad', focus: '4-7', state: 's1:hot s2:hot s3:hot s4:hot pr:row0 ac:found',
          tags: [['pr', 'which drug by which route?', { dx: 10, dy: -32, tone: 'bad' }]],
          body: `Each extra detail becomes another property on the patient. With one drug it still reads well. With two, you cannot tell which drug goes into the vein and which into the spine.\n\nThe pairing was never stored, so no query can recover it. Here, a wrong guess can kill.` },
        { title: 'Prefer: make the relation a thing', alone: true, kind: 'Prefer', drop: 'c9 pa pb s1 pr', add: 'sa g1 g2 pa2 g3 p1', code: 'good', focus: '5-10', state: 'g1:new g2:new g3:new sa:found p1:row0',
          body: `Give the order its own node. Each participant hangs off it through a two-ended property.\n\nDose and date now belong to the **order**, which is where they were true. The nurse reads one node and sees drug and route together. Property graph modellers know this shape as an intermediate node.` },
        { title: 'A second order stays separate', alone: true, kind: 'Result', add: 'sb c92 pb2 h1 h2 h3 p2', code: 'good', focus: '5-10', state: 'h1:new h2:new h3:new sb:found p2:row0',
          body: `Add the methotrexate order and nothing gets mixed up. You can stop one, change its dose or attach a signature without touching the other.\n\nThe cost is one more hop in every query, and more nodes. That is a fair price if anyone asks about the order itself.` },
        { title: 'Say what a complete order has', alone: true, kind: 'Validate', drop: 'pb2 p1', code: 'shape', focus: '6-9', state: 'sb:found h2:hot',
          tags: [['sb', 'route missing', { dx: 10, dy: 74, tone: 'bad' }]],
          body: `Splitting a fact into parts means a part can go missing. Here a load failed halfway and \`order-2\` lost its route, much like the unlabelled solutions in the WHO alert.\n\nPin it down with a SHACL shape: exactly one drug and one route. Without that, incomplete orders look like valid ones.` },
        { title: 'Keep a shortcut if you need it', near: 'c7', kind: 'Trade-off', drop: 'sb p2 c92', add: 'sc', code: 'short', focus: '3', state: 'sc:new g1:hot g2:hot', run: 'ac sa c7',
          body: `Some queries only ask who receives what, for example to find every patient on a recalled drug. In the picture, five more orders link other patients to vincristine. Derive the direct edge from the orders with a rule and mark it as derived. Never edit it by hand.\n\nThe W3C organisation vocabulary takes the same approach: \`org:Membership\` nodes, plus a simple \`memberOf\` property.` },
        { title: 'When to add the node', alone: true, kind: 'Rule of thumb', drop: 'sc', code: 'good', state: 'sa:active ac:active c7:active pa2:active',
          body: `Name the node after a real thing: order, assignment, diagnosis, shipment. If the only name you can find is \`PatientDrugLink\`, you may not need it.\n\nFor notes about a single fact, such as its source or confidence, consider annotating the statement instead.`,
          facts: { title: 'Node or plain property?', rows: [['Three or more participants', 'drug order', 'node', true], ['Starts, ends, has an ID', 'membership', 'node'], ['Order matters', 'flight stops', 'list'], ['Two things, no details', 'ward partOf hospital', 'property']] } },
      ],
      quiz: { q: 'You record that a supplier delivers a chip to a plant, at a price and from a start date. Which model holds up?', options: ['Supply agreement node linked to all of them', 'Chip properties on the supplier node', 'Three separate two-way properties', 'A Supplied subclass of Chip'], answer: 0, why: 'The agreement has several participants and its own facts, and a supplier can have many. Separate properties lose track of which price belongs to which chip.' },
      sources: [['W3C: defining n-ary relations', 'https://www.w3.org/TR/swbp-n-aryRelations/'], ['W3C Organization Ontology: membership', 'https://www.w3.org/TR/vocab-org/']],
    },

    {
      slug: 'roles-are-not-subclasses', title: 'Roles Are Not Subclasses',
      real: { name: 'FHIR: the person and the role', text: `FHIR is a standard for exchanging health records. One practitioner may have several roles, in several organizations, and permission for a role can end on a date. The same human may also appear as a relative of a patient. So FHIR keeps each role in its own record, PractitionerRole, apart from the practitioner.`,
        source: ['HL7 FHIR R4: Practitioner', 'https://hl7.org/fhir/R4/practitioner.html'] },
      code: {
        bad: { title: 'Role as class', tab: 'Bad', lang: 'turtle', tone: 'bad', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.hospital.example/ont#>
PREFIX d:    <https://id.hospital.example/data/>

ex:Nurse   rdfs:subClassOf ex:Person .
ex:Patient rdfs:subClassOf ex:Person ;
  owl:disjointWith ex:Nurse .

d:sam-reyes a ex:Nurse , ex:Patient .
# inconsistent, and nothing says since when` },
        good: { title: 'Role as fact', tab: 'Good', lang: 'turtle', tone: 'good', src: `
PREFIX org: <http://www.w3.org/ns/org#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
PREFIX ex:  <https://id.hospital.example/ont#>
PREFIX d:   <https://id.hospital.example/data/>

d:sam-reyes a ex:Person .
d:job-1 a org:Membership ;
  org:member       d:sam-reyes ;
  org:organization d:city-hospital ;
  org:role         ex:nurse ;
  ex:startDate "2021-04-01"^^xsd:date ;
  ex:endDate   "2026-09-30"^^xsd:date .` },
        query: { title: 'Who is active', tab: 'Query', lang: 'sparql', src: `
PREFIX org: <http://www.w3.org/ns/org#>
PREFIX ex:  <https://id.hospital.example/ont#>

SELECT ?person WHERE {
  ?m org:member ?person ;
     org:role   ex:nurse .
  FILTER NOT EXISTS { ?m ex:endDate ?end }
}
# planned future end dates need a date test` },
      },
      scene: {
        per: node(0, -150, 'Person', { badge: 'class' }), emp: node(-170, -30, 'Nurse', { badge: 'class' }), cus: node(170, -30, 'Patient', { badge: 'class' }), ana: node(0, 110, 'Sam Reyes'),
        s1: edge('emp', 'per', 'subClassOf'), s2: edge('cus', 'per', 'subClassOf'), t1: edge('ana', 'emp', 'a'), t2: edge('ana', 'cus', 'a'), dj: edge('emp', 'cus', 'disjointWith', { arrow: false }),
        test: panel(210, 135, 'Can it stop, and Sam remain?', ['Nurse: yes, Sam resigns', 'Patient: yes, Sam goes home', 'Person: no'], { w: 220 }),
        m1: node(-20, -60, 'job-1', { badge: 'Membership' }), acme: node(200, -140, 'City Hospital'), r1: node(210, 0, 'nurse', { badge: 'Role' }),
        e1: edge('m1', 'ana', 'member'), e2: edge('m1', 'acme', 'organization'), e3: edge('m1', 'r1', 'role'),
        m2: node(-20, 130, 'stay-1', { badge: 'Admission' }), r2: node(210, 150, 'patient', { badge: 'Role' }), f1: edge('m2', 'ana', 'person'), f3: edge('m2', 'r2', 'role'),
        d1: panel(-150, -170, 'job-1', ['2021-04 to 2026-09'], { w: 145 }),
      },
      around: `
        acme: <job-2, <job-3, <job-4, <job-5, Ward 3, Ward 7
        r1: <job-2, <job-3, <job-6
        r2: <stay-2, <stay-3
        job-2: Person 14
        job-3: Person 22
        job-4: Person 31, doctor
        job-5: Person 35, porter
        job-6: Person 40, Lake Clinic
        stay-2: Person 14, Ward 3
        stay-3: Person 52, Ward 7`,
      steps: [
        { title: 'Avoid: a class for every role', kind: 'Avoid', add: 'per emp cus s1 s2', code: 'bad', focus: '6-8', state: 's1:hot s2:hot emp:active cus:active',
          body: `A hospital models its people. A nurse is a kind of person. A patient is a kind of person. The sentences sound right, so both become subclasses, and someone adds that they are disjoint.\n\nThe diagram looks tidy in the review. Real people have not been loaded yet.` },
        { title: 'Sam breaks it', kind: 'Avoid', add: 'ana t1 t2 dj', code: 'bad', focus: '8,10-11', state: 't1:hot t2:hot dj:hot ana:found',
          tags: [['ana', 'both, since when?', { dy: 72, tone: 'bad' }]],
          body: `Sam, invented like everyone here, is a nurse at City Hospital and is then admitted there. With disjoint classes the data is now contradictory.\n\nWithout them there is still trouble. When Sam resigns you must delete a type, and the history goes with it. A type also cannot hold a start date.` },
        { title: 'The test: can it stop?', kind: 'Method', drop: 'dj', add: 'test', code: 'bad', focus: '6-7', state: 'test:row0:row1:row2 emp:out cus:out per:found',
          body: `Ask whether a thing can stop being X and still exist. Sam can stop being a nurse here. Sam cannot stop being a person.\n\nIf it can stop, X is a **role** or a **state**. If it cannot, X is a kind, and a subclass is fine.` },
        { title: 'Prefer: the role is a fact', kind: 'Prefer', drop: 'per emp cus test', add: 'm1 acme r1 e1 e2 e3 d1', move: { ana: [-230, 40] }, code: 'good', focus: '6-12', state: 'e1:new e2:new e3:new m1:found d1:row0',
          body: `Sam is a \`Person\`, always. The job is a separate node that links the person, the hospital and the role, with dates. FHIR's PractitionerRole has the same parts.\n\nIAM works the same way. You do not create a new kind of user for each permission. You **bind** a user to a role, in a scope.` },
        { title: 'Two roles, no conflict', kind: 'Result', add: 'm2 r2 f1 f3', code: 'good', focus: '7-12', state: 'f1:new f3:new m2:found ana:active',
          body: `The hospital stay gets a node of its own. Both roles can be true together, as they are for Person 14 too, and a third needs no change to the ontology. An access review can now ask: did this nurse open their own patient record?\n\nIn this model a role is an instance, so the list of roles is data. Someone can add one without a schema release.` },
        { title: 'Ending a role keeps the past', kind: 'Result', code: 'query', focus: '5-7', state: 'm1:out r1:out acme:out e1:out e2:out e3:out d1:out m2:active f1:hot f3:hot ana:found', run: 'ana m2 r2',
          body: `Sam resigns, so the job gets an end date. Nothing is deleted. Access can be switched off, and you can still answer "who worked on this ward in March?"\n\nThe cost is that "all current nurses" is now a query with a condition on dates. Put it behind a view so that each team does not write its own.` },
        { title: 'Where else this shows up', kind: 'Rule of thumb', code: 'good', state: 'ana:active m1:active m2:active',
          body: `The same mistake appears as \`ProductionServer\`, \`SuspendedAccount\` or \`LateOrder\`. Each is a state that changes.\n\nSubclasses are right when the kind is permanent and has its own properties. And if you need no dates and no history, a plain \`status\` property is enough.`,
          facts: { title: 'Kind, role or state?', rows: [['Person, Hospital', 'permanent', 'subclass'], ['Nurse, Patient', 'role in a relation', 'own node', true], ['Suspended', 'changes over time', 'status'], ['Truck, Forklift', 'permanent', 'subclass']] } },
      ],
      quiz: { q: 'Which of these is safe to model as a subclass of `Server`?', options: ['ProductionServer', 'PatchedServer', 'IdleServer', 'BareMetalServer'], answer: 3, why: 'A bare metal machine stays one for life and has its own properties. The other three describe how a server is used, or its state today, and all of them change.' },
      sources: [['HL7 FHIR R4: PractitionerRole', 'https://hl7.org/fhir/R4/practitionerrole.html'], ['HL7 FHIR R4: Person, one human with several records', 'https://hl7.org/fhir/R4/person.html'], ['W3C Organization Ontology: membership and roles', 'https://www.w3.org/TR/vocab-org/'], ['Ontology Development 101', 'https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html']],
    },

    {
      slug: 'naming-and-uris', title: 'Naming and URIs',
      real: { name: 'URI rules for UK public data', text: `In 2009 the UK government set rules for web addresses that identify public things such as schools and roads. A department can lose a job to another department, so its name in the address would soon be wrong. The rule: the domain must not contain the department's name, and must be kept in perpetuity.`,
        source: ['UK CTO Council: Designing URI Sets (PDF)', 'https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/60975/designing-URI-sets-uk-public-sector.pdf'] },
      code: {
        bad: { title: 'Fragile', tab: 'Bad', lang: 'turtle', tone: 'bad', src: `
PREFIX owl: <http://www.w3.org/2002/07/owl#>
PREFIX so: <https://schools-office.example/v2/list.ttl#>

so:primary_schools a owl:Class .
so:Operates a owl:ObjectProperty .
so:hill-road a so:primary_schools .` },
        good: { title: 'Stable', tab: 'Good', lang: 'turtle', tone: 'good', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.gov.example/ont#>
PREFIX s:    <https://id.gov.example/school/>

ex:School a owl:Class ;
  rdfs:label "School"@en ;
  rdfs:comment "A place that teaches enrolled pupils."@en .
ex:operatedBy a owl:ObjectProperty .
s:4821 a ex:School ;
  rdfs:label "Hill Road School"@en .` },
        version: { title: 'Versions', tab: 'Version', lang: 'turtle', src: `
PREFIX dct: <http://purl.org/dc/terms/>
# plus the same prefixes as in Good
<https://id.gov.example/ont> a owl:Ontology ;
  owl:versionIRI
    <https://id.gov.example/ont/2.1.0> ;
  owl:versionInfo "2.1.0" .

ex:ownedBy a owl:ObjectProperty ;
  owl:deprecated true ;
  dct:isReplacedBy ex:operatedBy .` },
      },
      scene: {
        old: node(0, -10, 'hill-road', { badge: 'schools-office/v2' }), g1: node(-240, -110, 'Exam results'), g2: node(-240, 100, 'Funding rules'), g3: node(240, -110, 'Parent chatbot'), g4: node(240, 100, 'School map'),
        a1: edge('g1', 'old', 'refers to'), a2: edge('g2', 'old', 'refers to'), a3: edge('g3', 'old', 'refers to'), a4: edge('g4', 'old', 'refers to'),
        neu: node(0, -10, 's/4821', { badge: 'id.gov' }), lab: panel(0, 130, 'labels can change', ['Hill Road School', 'was: Hill Road Primary'], { w: 170 }),
        b1: edge('g1', 'neu', 'refers to'), b2: edge('g2', 'neu', 'refers to'), b3: edge('g3', 'neu', 'refers to'), b4: edge('g4', 'neu', 'refers to'),
        nb: panel(-175, 0, 'Mixed styles', ['primary_schools', 'Operates', 'has-Head', 'schlOwnr', 'Schools, Trust'], { w: 160 }), ng: panel(175, 0, 'One convention', ['School', 'operatedBy', 'hasHead', 'schoolOwner', 'School, Trust'], { w: 160 }), fix: edge('nb', 'ng', 'rename once'),
        hash: panel(-170, -110, 'Hash:  /ont#School', ['one request, whole file', 'small, stable vocabularies'], { w: 220 }), slash: panel(170, -110, 'Slash:  /school/4821', ['one request per thing', 'large, growing data'], { w: 210 }),
        cl: node(0, 110, 'Client'), c1: edge('cl', 'hash', 'GET /ont'), c2: edge('cl', 'slash', 'GET, then 303'),
        v1: node(-220, -60, 'ownedBy', { badge: 'deprecated' }), v2: node(50, -60, 'operatedBy'), rep: edge('v1', 'v2', 'isReplacedBy'), o1: node(-220, 120, 'Old consumer'), o2: node(50, 120, 'New consumer'), u1: edge('o1', 'v1', 'uses'), u2: edge('o2', 'v2', 'uses'), ver: panel(245, 30, 'ontology', ['version 2.1.0', 'terms: no version'], { w: 150 }),
      },
      around: `
        g1: <League table, <Parent letters, <School report
        g2: <Payment run, <Budget plan, <Audit report
        g3: <Parent app, <Help desk, <Admissions page
        g4: <Bus planner, <Admissions page, <Catchment map
        League table: <Press office
        School report: <Inspection plan
        Payment run: <Bank file, <Payroll
        Budget plan: <Audit report
        Bus planner: <Bus timetable
        Inspection plan: <Audit report
        Catchment map: <Housing portal`,
      steps: [
        { title: 'Avoid: facts inside the address', kind: 'Avoid', add: 'old g1 g2 g3 g4 a1 a2 a3 a4', code: 'bad', focus: '2', state: 'old:found',
          tags: [['old', 'office, version, file type', { dy: 78, tone: 'bad' }]],
          body: `An invented Schools Office publishes a list of schools. In RDF every thing is named by a **URI**, a web address used as an identifier. Other systems store that address.\n\nThis one contains the office, a version, a file extension and the school's name. All four can change, and each change breaks every reference.` },
        { title: 'Then the office is merged', near: 'g1 g2 g3 g4', kind: 'Failure', code: 'bad', focus: '2,6', state: 'old:ghost a1:out a2:out a3:out a4:out g1:active g2:active g3:active g4:active',
          tags: [['old', 'nothing here now', { dy: 78, tone: 'bad' }]],
          body: `The Schools Office becomes part of a new department and the data is reloaded under a new host name. Four consumers now point at nothing, and everything fed by them is at risk too.\n\nThe funding rules are the serious case. A rule that matches no school may raise no error. It just stops applying, and the school is not paid.` },
        { title: 'Prefer: dull and permanent', kind: 'Prefer', drop: 'old', add: 'neu b1 b2 b3 b4 lab', code: 'good', focus: '3-4,10-11', state: 'b1:new b2:new b3:new b4:new neu:found lab:row0',
          body: `Use a domain set aside for identifiers, with no department in it, and a number that means nothing. Put the readable name in \`rdfs:label\`, where it can change freely.\n\nIt is the same reasoning as a surrogate key in SQL, except that this key is shared across systems and organisations.` },
        { title: 'One naming convention', kind: 'Bad and good', drop: 'neu g1 g2 g3 g4 lab', add: 'nb ng fix', code: 'good', focus: '6-9', state: 'ng:row0:row1:row2:row3:row4 fix:new',
          body: `Classes: singular nouns, \`UpperCamel\`. Properties: \`lowerCamel\`, and readable as a sentence: "school operatedBy trust". No abbreviations.\n\nTerms of the ontology may be readable, because people type them in queries. Give each one a label and a one-line definition.` },
        { title: 'Hash or slash', kind: 'Trade-off', drop: 'nb ng', add: 'hash slash cl c1 c2', code: 'good', focus: '3-4', state: 'c1:hot c2:hot hash:row1 slash:row1',
          body: `The part after \`#\` is never sent to the server, so a client fetches the whole vocabulary at once. That suits an ontology.\n\nWith \`/\` each school has its own address, and the server can redirect (HTTP 303) to a page about it. That suits large data. You can use both.` },
        { title: 'Version the file, not the term', kind: 'Prefer', drop: 'hash slash cl', add: 'v1 v2 rep o1 o2 u1 u2 ver', code: 'version', focus: '3-6,8-10', state: 'v1:out rep:new v2:found u2:hot ver:row0:row1',
          body: `Put the version on the ontology with \`versionIRI\`. With \`/v2/\` inside every term, each release would create a new, unrelated \`School\`.\n\nNever delete a published term, and never reuse one for a new meaning. Mark it deprecated and point to its successor.` },
        { title: 'Decide this before you load', kind: 'Rule of thumb', code: 'good', state: 'v2:active o2:active v1:active o1:active',
          body: `Identifiers are among the hardest parts of a graph to change later. Agree on the pattern in the first week, and review it like a public API. Ask of each part: will this still be true after the next reorganisation?\n\nFor a throwaway prototype, any prefix will do. Just do not let another system store it.`,
          facts: { title: 'Where does it go?', rows: [['Display name', 'rdfs:label', 'changes'], ['Owner, status', 'a property', 'changes'], ['Ontology version', 'versionIRI', 'per release'], ['The URI', 'opaque, permanent', 'never', true]] } },
      ],
      quiz: { q: 'You release version 3 of the schools ontology. `School` keeps its meaning and two properties are renamed. What happens to the URIs?', options: ['All terms move to a /v3/ address', 'Old properties are deleted from the file', 'School stays, old properties are deprecated', 'School gets a new URI and a sameAs link'], answer: 2, why: 'A term that means the same keeps its address. Renamed properties stay published and point to their replacements, so existing queries and data keep working.' },
      sources: [['W3C: Cool URIs for the Semantic Web', 'https://www.w3.org/TR/cooluris/'], ['OWL 2: ontology versions and annotations', 'https://www.w3.org/TR/owl2-syntax/'], ['OOPS! pitfall catalogue (P8, P22, P36)', 'https://oops.linkeddata.es/catalogue.jsp']],
    },

    {
      slug: 'ontology-pitfalls', title: 'Ontology Pitfalls',
      real: { name: 'The NCI Thesaurus study', text: `The NCI Thesaurus is a large cancer vocabulary, also published in OWL. In a 2010 study, two experts rated 354 of its "some" statements. 176 were judged incorrect. One says that every small cell carcinoma of the ureter comes with pain. A program that reasons with it could rule out that cancer for a patient without pain.`,
        source: ['Schulz et al.: The Pitfalls of Thesaurus Ontologization', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3041372/'] },
      code: {
        is: { title: 'Home-made "is"', tab: 'Is', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.clinic.example/ont#>
PREFIX d:    <https://id.clinic.example/data/>

# avoid: a word no reasoner understands
ex:Carcinoma ex:is ex:Cancer .
d:tumor-9    ex:is ex:Carcinoma .

# prefer: terms with a defined meaning
ex:Carcinoma rdfs:subClassOf ex:Cancer .
d:tumor-9    a ex:Carcinoma .` },
        only: { title: 'Only or some', tab: 'Only', lang: 'turtle', src: `
# same prefixes
# avoid: "all its findings are pain"
ex:PainfulTumor owl:equivalentClass [
  a owl:Restriction ; owl:onProperty ex:hasFinding ;
  owl:allValuesFrom ex:Pain ] .

# prefer: "it has a finding that is pain"
ex:PainfulTumor owl:equivalentClass [
  a owl:Restriction ; owl:onProperty ex:hasFinding ;
  owl:someValuesFrom ex:Pain ] .` },
        inv: { title: 'False inverse', tab: 'Inverse', lang: 'turtle', src: `
# same prefixes
# avoid: not the same link in reverse
ex:relieves owl:inverseOf ex:causedBy .

# prefer: the true reverse, or no axiom
ex:relieves owl:inverseOf ex:relievedBy .
ex:causedBy owl:inverseOf ex:causes .` },
      },
      scene: {
        sv: node(80, -110, 'Cancer', { badge: 'class' }), vm: node(-90, 0, 'Carcinoma', { badge: 'class' }), v9: node(-250, 120, 'tumor-9'),
        i1: edge('vm', 'sv', 'ex:is'), i2: edge('v9', 'vm', 'ex:is'), j1: edge('vm', 'sv', 'subClassOf'), j2: edge('v9', 'vm', 'a'), j3: edge('v9', 'sv', 'a', { dash: true, bend: 100 }), q: panel(230, 60, 'all cancers?', ['0 rows'], { w: 130 }), q2: panel(230, 60, 'all cancers?', ['tumor-9'], { w: 130 }),
        os: node(0, -140, 'PainfulTumor', { badge: 'class' }), bi: node(-170, 20, 'tumor-9'), or: node(170, 20, 'tumor-4'), pt: node(-170, 170, 'flank pain'), ow: edge('bi', 'pt', 'hasFinding'), o1: edge('bi', 'os', 'a', { dash: true }), o2: edge('or', 'os', 'a', { dash: true }), zero: panel(170, 135, 'tumor-4', ['findings: none'], { w: 120 }),
        pr: node(-200, -40, 'morphine'), ck: node(60, -60, 'pain'), m1: edge('pr', 'ck', 'relieves'), m2: edge('ck', 'pr', 'causedBy', { dash: true, bend: 75 }), pg: node(250, 110, 'tumor-9'), m3: edge('ck', 'pg', 'causedBy'), m4: edge('pg', 'ck', 'relieves', { dash: true, bend: 75 }),
        res: node(0, -130, 'Cancer', { badge: 'class' }), r1: node(-230, 0, 'Carcinoma'), r2: node(-75, 60, 'Sarcoma'), r3: node(75, 60, 'Lymphoma'), r4: node(240, 0, 'OtherCancer'), k1: edge('r1', 'res'), k2: edge('r2', 'res'), k3: edge('r3', 'res'), k4: edge('r4', 'res'), oth: panel(230, 135, 'in OtherCancer', ['tumor-17', 'tumor-42', '312 more'], { w: 150 }),
      },
      around: `
        r1: <adenocarcinoma, <squamous cell, <carcinosarcoma
        r2: <osteosarcoma, <liposarcoma, <carcinosarcoma
        r3: <Hodgkin, <B-cell, <T-cell
        r4: <tumor-18, <tumor-21, <tumor-23, <tumor-30, <tumor-36, <tumor-51
        tumor-18: skin
        tumor-30: skin
        tumor-36: eye
        adenocarcinoma: <tumor-9
        osteosarcoma: <tumor-12
        B-cell: <tumor-26`,
      steps: [
        { title: 'Avoid: a home-made "is"', kind: 'Avoid', add: 'sv vm v9 i1 i2 q', code: 'is', focus: '6-8', state: 'i1:hot i2:hot q:row0',
          tags: [['vm', 'no rule attached', { dx: 10, dy: 74, tone: 'bad' }]],
          body: `A clinic builds a small cancer ontology, invented for this lesson. A modeller adds an \`is\` property. People read it without trouble. To a reasoner it is a property like any other, with no rule attached.\n\nSo \`tumor-9\` is missing when a doctor lists all cancers. The OOPS! catalogue, a list of 41 common pitfalls, rates this one critical (P03).` },
        { title: 'Prefer: the built-in terms', kind: 'Prefer', drop: 'i1 i2 q', add: 'j1 j2 j3 q2', code: 'is', focus: '10-12', state: 'j1:new j2:new j3:new q2:row0 v9:found', run: 'v9 vm sv',
          body: `English "is" hides three meanings. Use \`subClassOf\` for a kind of, \`a\` for an instance of, and \`sameAs\` for the very same thing.\n\nThat \`tumor-9\` is a cancer now follows from the data, and tools that support the standard agree on it.` },
        { title: 'Avoid: "only" when you mean "some"', kind: 'Avoid', drop: 'sv vm v9 q2', add: 'os bi or pt ow zero o2', code: 'only', focus: '3-5', state: 'or:found o2:hot zero:row0',
          tags: [['os', 'no findings, still fits', { dx: 150, dy: 0, tone: 'bad' }]],
          body: `\`allValuesFrom\` says: **if** there are findings, all are pain. A tumor known to have no findings passes, because nothing contradicts it.\n\nThe list of patients who need pain treatment can now contain one who feels nothing. Pitfall P14, also critical.` },
        { title: 'Prefer: "some" as the default', kind: 'Prefer', drop: 'o2', add: 'o1', code: 'only', focus: '8-10', state: 'o1:new bi:found ow:hot or:out zero:out',
          body: `\`someValuesFrom\` needs at least one finding that is pain. \`tumor-9\` qualifies and \`tumor-4\` does not. Most everyday rules mean "some".\n\nBut it is still a strong claim. "Every carcinoma has some pain" is about **every** carcinoma. That is the NCI error: a finding that may occur was written as one that always does. Say the rule in words before you write it.` },
        { title: 'Avoid: a false inverse', kind: 'Avoid', drop: 'os bi or pt zero', add: 'pr ck pg m1 m2 m3 m4', code: 'inv', focus: '3', state: 'm1:hot m2:new m3:hot m4:new pr:found',
          tags: [['pr', 'morphine causes the pain?', { dx: 0, dy: 74, tone: 'bad' }]],
          body: `A drug \`relieves\` a symptom, and a symptom is \`causedBy\` a disease. The arrows run in opposite directions, so someone links them as inverses. Now the pain is caused by morphine, and the tumor relieves pain.\n\nA doctor who asks for the causes of the pain gets the painkiller in the list (P05).` },
        { title: 'Avoid: the leftover class', near: 'r4', kind: 'Avoid', drop: 'pr ck pg', add: 'res r1 r2 r3 r4 k1 k2 k3 k4 oth', code: 'is', state: 'r4:found oth:row0:row1:row2 k4:hot',
          body: `\`OtherCancer\` holds whatever fits nowhere else (P21). It becomes false the day you add a \`Melanoma\` class, because its members should move and nobody moves them. Counts of melanoma are then too low.\n\nType such items as plain \`Cancer\`. The most general class that is true is a correct answer.` },
        { title: 'Scan before every release', kind: 'Rule of thumb', drop: 'r4 oth', code: 'inv', state: 'res:active r1:active r2:active r3:active',
          body: `Tools can find many of these. Run a pitfall scanner and a reasoner in CI, then have a domain expert read the **inferred** facts aloud. In the NCI study it was experts who found the errors.\n\nScanners mostly judge form. It takes a person who knows medicine to say that not every such tumor hurts.`,
          facts: { title: 'Fix these first (OOPS!)', rows: [['P05 Wrong inverse', 'invents facts', 'critical', true], ['P14 Misused "only"', 'admits empty cases', 'critical'], ['P19 Several domains', 'means AND', 'critical'], ['P10 No disjointness', 'hides errors', 'important'], ['P08 No labels', 'hard to use', 'minor']] } },
      ],
      quiz: { q: 'Impact analysis shows databases "depending on" the apps that use them. The loaded data is correct. Where do you look first?', options: ['Missing labels on the properties', 'A wrong inverse or symmetric axiom', 'The hash or slash choice in the URIs', 'Too many subclasses of Database'], answer: 1, why: 'If loaded facts are right and answers contain reversed ones, an axiom is generating them. A false inverseOf, or marking dependsOn as symmetric, produces exactly this.' },
      sources: [['OOPS! ontology pitfall catalogue', 'https://oops.linkeddata.es/catalogue.jsp'], ['Ontology Development 101', 'https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html'], ['OWL 2 Primer: property restrictions', 'https://www.w3.org/TR/owl2-primer/']],
    },

    {
      slug: 'operational-ontologies', title: 'Operational Ontologies',
      real: { name: 'Airbus and the A350 ramp-up', text: `In late 2015 Airbus had to build the A350 faster. Each aircraft has five million parts and is built by hundreds of teams in four countries. Schedules, work orders and quality issues were spread across them. Airbus needed to see which tasks were open, and why. Palantir says its Foundry platform joined the data in one interface.`,
        source: ['Palantir: Airbus and Skywise', 'https://www.palantir.com/impact/airbus/'] },
      code: {
        action: { title: 'One action', tab: 'Action', lang: 'text', tone: 'good', src: `
ACTION  Move Work Order
input   workOrder, newStation, reason
allowed role = ProductionLead
check   workOrder.status is not "done"
change  workOrder.station = newStation
        workOrder.status  = "moved"
        link workOrder to new MoveEvent
then    notify the new station's team
audit   who, when, reason, before, after` },
        sprawl: { title: 'Too many', tab: 'Sprawl', lang: 'text', tone: 'bad', src: `
Set Work Order Station
Set Work Order Status
Set Work Order Due Date
Set Move Reason
Create Move Event
Notify Station Team
... 20 more, in an order nobody wrote down` },
        change: { title: 'Changes', tab: 'Change', lang: 'text', src: `
safe      add a property, add a link type
careful   tighten a rule, change a default
breaking  rename, remove, change a key

breaking changes: add the new one, move the
readers, stop writing the old one, remove it` },
      },
      scene: {
        cust: node(-240, -120, 'Part'), ord: node(-60, -50, 'Aircraft'), shp: node(120, 30, 'Work order'), car: node(280, -70, 'Station'),
        l1: edge('cust', 'ord', 'fitted to'), l2: edge('ord', 'shp', 'has'), l3: edge('shp', 'car', 'done at'),
        act: node(-70, 130, 'Move', { badge: 'action' }), usr: node(-270, 50, 'Lead'), agt: node(-270, 180, 'LLM agent'), a1: edge('usr', 'act', 'submits'), a3: edge('agt', 'act', 'proposes'), a2: edge('act', 'shp', 'edits'),
        c1: node(-220, -110, 'Factory Defect'), c2: node(0, -140, 'Supplier Defect'), c3: node(220, -110, 'Airline Defect'), rep: node(0, 60, 'Open defects?'), q1: edge('rep', 'c1', 'asks', { dash: true }), q2: edge('rep', 'c2', 'asks', { dash: true }), q3: edge('rep', 'c3', 'asks', { dash: true }),
        one: node(0, 60, 'Defect'), p1: edge('c1', 'one', 'feeds'), p2: edge('c2', 'one', 'feeds'), p3: edge('c3', 'one', 'feeds'), key: panel(220, 100, 'Merge rules', ['key: defect_id', 'status: factory wins', 'part no: supplier wins'], { w: 165 }),
        b1: node(-250, -110, 'Set station'), b2: node(-250, 0, 'Set status'), b3: node(-250, 110, 'Set reason'), sh2: node(0, 0, 'Work order'), t1: edge('b1', 'sh2', 'edits'), t2: edge('b2', 'sh2', ''), t3: edge('b3', 'sh2', ''), half: panel(210, 0, 'work order 77', ['station: new', 'status: in progress', 'reason: missing'], { w: 150 }),
        pro: node(-250, 40, 'Proposal'), rev: node(-80, -50, 'Review'), tst: node(90, 40, 'Test run'), rel: node(260, -50, 'Release'), w1: edge('pro', 'rev', 'diff'), w2: edge('rev', 'tst', 'approve'), w3: edge('tst', 'rel', 'pass'), own: panel(-80, 110, 'Every type has', ['an owner', 'a definition', 'known consumers'], { w: 150 }),
      },
      steps: [
        { title: 'The same word, another meaning', kind: 'Concept', add: 'cust ord shp car l1 l2 l3', code: 'action', state: 'cust:active ord:active shp:active car:active',
          body: `A part is late, so a station cannot finish its work. The shift lead must see which orders are stuck. The model here is a simplified example, not Airbus's own.\n\nIn Palantir Foundry and similar platforms, "ontology" means a live layer over company data. **Object types** map to datasets, and **link types** connect them. It is closer to an application model than to OWL. The aim is to run daily work, not to derive facts by logic.` },
        { title: 'Actions make it operational', kind: 'Key idea', add: 'act usr a1 a2', code: 'action', focus: '1-9', state: 'act:found a1:hot a2:hot shp:active', run: 'usr act shp',
          body: `Seeing the stuck order is not enough. The lead must move it to a later station. An **action type** defines a set of edits that a user can make at once, with its inputs, checks and side effects.\n\nSo writes go through business operations with permissions. OWL has no counterpart. It describes facts and has nothing to say about changing them.` },
        { title: 'A safe surface for agents', kind: 'Agents', add: 'agt a3', code: 'action', focus: '3-4,9', state: 'agt:found a3:new act:active a1:hot', run: 'agt act',
          body: `An LLM agent with raw write access can do anything its credentials allow. An agent limited to actions can only do what the business has defined, with the same checks as a person.\n\nLet it propose the move, and let the lead submit it when a mistake would stop the line.` },
        { title: 'Avoid: one type per source system', kind: 'Avoid', drop: 'cust ord shp car act usr agt', add: 'c1 c2 c3 rep q1 q2 q3', code: 'change', state: 'c1:active c2:active c3:active rep:found',
          tags: [['rep', 'three partial answers', { dy: 74, tone: 'bad' }]],
          body: `Three systems record defects, so three object types appear. Every link, action and report must now be built three times, and nobody can say how many defects are open.\n\nPalantir's own guide calls this **System Silos**. Types split by department are the same mistake.` },
        { title: 'Prefer: one type, merged upstream', kind: 'Prefer', drop: 'rep', add: 'one p1 p2 p3 key', code: 'change', state: 'one:found p1:new p2:new p3:new key:row0:row1:row2',
          body: `Model the real defect once. Join the sources in a pipeline, on a shared key, with written rules for which source wins each field.\n\nDo not overcorrect. A single \`Asset\` type for aircraft, tools and buildings is the **God Object**: mostly empty fields and rules full of exceptions.` },
        { title: 'Avoid: one action per field', kind: 'Avoid', drop: 'c1 c2 c3 one key', add: 'b1 b2 b3 sh2 t1 t2 t3 half', code: 'sprawl', focus: '1-7', state: 't1:hot b2:out b3:out t2:out t3:out half:row1:row2',
          tags: [['sh2', 'stopped halfway', { dy: 74, tone: 'bad' }]],
          body: `Actions that each set one property are database updates with a button. A lead runs the first and forgets the rest. The order sits at a new station, and the team there was never told why.\n\nName actions after the operation: Move Work Order, Close Defect. Bundle all the edits that belong together.` },
        { title: 'Govern it like a public API', kind: 'Rule of thumb', drop: 'b1 b2 b3 sh2 half', add: 'pro rev tst rel own w1 w2 w3', code: 'change', focus: '1-6', state: 'w1:hot w2:hot w3:hot own:row0:row1:row2', run: 'pro rev tst rel',
          body: `Applications, reports and agents all read this model, so a rename is a breaking change. If \`station\` changes its name overnight, the morning shift opens an empty screen. Review the diff, test against known consumers, then release.\n\nIt also ties you to a platform. Keep the definitions in a form you can take with you.`,
          facts: { title: 'Two things called ontology', rows: [['Main purpose', 'OWL: meaning', 'ops: running work'], ['Built from', 'classes, axioms', 'objects, links'], ['Changes', 'not covered', 'actions', true], ['Access control', 'not covered', 'roles']] } },
      ],
      quiz: { q: 'Your platform team proposes 26 actions on `Employee`, such as "Update Manager" and "Update Department". What do you ask for?', options: ['The same actions, with better labels', 'A separate Employee type for each team', 'Direct table access for the HR users', 'Actions such as "Transfer Employee"'], answer: 3, why: 'A transfer changes the manager, department and location together, with one check and one audit entry. Field-level actions leave records half changed.' },
      sources: [['Palantir: ontology anti-patterns', 'https://www.palantir.com/docs/foundry/ontology/ontology-anti-patterns'], ['Palantir: ontology core concepts', 'https://www.palantir.com/docs/foundry/ontology/core-concepts'], ['Palantir: ontology overview', 'https://www.palantir.com/docs/foundry/ontology/overview']],
    },

    {
      slug: 'ontology-on-a-property-graph', title: 'Ontology on a Property Graph',
      real: { name: 'StudyBuilder at Novo Nordisk', text: `Clinical trial sites must describe a blood pressure measurement in the same words, or the results cannot be matched. Novo Nordisk tracked such standards in more than 300 tables, and the number kept growing. It built StudyBuilder on a Neo4j graph to replace them. Shared meaning had to live in a property graph.`,
        source: ['Neo4j: Novo Nordisk customer story', 'https://neo4j.com/customer-stories/novo-nordisk/'] },
      code: {
        ont: { title: 'The meaning', tab: 'OWL', lang: 'turtle', src: `
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX ex:   <https://id.trials.example/ont#>

ex:Activity rdfs:subClassOf ex:Concept .
ex:memberOf a owl:TransitiveProperty ;
  owl:inverseOf ex:hasMember .` },
        type: { title: 'The gate', tab: 'Type', lang: 'cypher', src: `
ALTER CURRENT GRAPH TYPE SET {
  (:Activity => :Concept {
     id :: STRING IS KEY,
     name :: STRING NOT NULL }),
  (:Group => { id :: STRING IS KEY }),
  (:Concept)-[:MEMBER_OF =>
     { since :: DATE }]->(:Group),
  (:Group)-[:PART_OF =>]->(:Group)
}` },
        query: { title: 'The rule', tab: 'Query', lang: 'cypher', src: `
// transitive membership, worked out on read
MATCH (c:Concept {id: 'systolic-bp'})
      -[:MEMBER_OF]->(:Group)
      -[:PART_OF]->*(g:Group)
RETURN DISTINCT g.id;

// inverse: read the same edge backwards
MATCH (g:Group {id: 'blood-pressure'})
      <-[:MEMBER_OF]-(c)
RETURN c.id;` },
      },
      scene: {
        top: slab(-150, -90, 'Ontology', { a: 270, b: 140 }), bot: slab(150, 90, 'Property graph', { a: 270, b: 140 }),
        cE: node(-215, -125, 'Activity'), cP: node(-80, -80, 'Concept'), sub: edge('cE', 'cP', ''),
        lE: node(80, 52, 'Activity'), lP: node(220, 100, 'Concept'),
        map: edge('top', 'bot', 'how?', { dash: true, bend: -70 }), mE: edge('cE', 'lE', 'label', { bend: 50 }), mP: edge('cP', 'lP', 'label', { bend: -50 }),
        ana: node(-240, 80, 'Systolic BP', { badge: 'Concept' }), sre: node(-50, 0, 'Blood pressure', { badge: 'Group' }), plat: node(140, -80, 'Vital signs', { badge: 'Group' }),
        e1: edge('ana', 'sre', 'MEMBER_OF'), e2: edge('sre', 'plat', 'PART_OF'), inf: edge('ana', 'plat', 'not inferred', { dash: true, bend: 110 }),
        inv: node(180, 110, 'site-31', { badge: 'Site' }), bad: edge('inv', 'sre', 'MEMBER_OF'),
        doc: node(-240, -90, 'Wiki diagram'), a1: node(20, -120, 'Trial import'), a2: node(20, 100, 'Lab import'), g: node(240, 0, 'Graph'), d1: edge('a1', 'g', 'Activity'), d2: edge('a2', 'g', 'Actvty'), d0: edge('doc', 'a1', 'read once'),
        git: node(-250, 0, 'Model in git'), ci: node(-70, 0, 'CI'), n1: edge('git', 'ci', 'build'), o1: node(90, -110, 'Graph type'), o2: node(90, 110, 'LLM prompt'), k1: edge('ci', 'o1', 'generate'), k2: edge('ci', 'o2', 'generate'), k3: edge('o1', 'g', 'enforce'),
      },
      around: `
        sre: <Diastolic BP, <Mean BP
        plat: <Heart rate, <Body temperature, <Breathing rate, <Oxygen saturation
        ana: <Visit 1, <Visit 2, mmHg
        Diastolic BP: <Visit 1, <Visit 2, mmHg
        Mean BP: mmHg
        Heart rate: <Visit 1, <Visit 2
        Body temperature: <Visit 1, Celsius
        Oxygen saturation: <Visit 3
        Visit 1: Trial 7
        Visit 2: Trial 7
        Visit 3: Trial 12
        inv: Trial 7, Trial 12, Country 4`,
      steps: [
        { title: 'You have a graph, not a reasoner', kind: 'Problem', add: 'top bot cE cP sub map', code: 'ont', focus: '5-7', state: 'map:hot cP:active cE:active',
          body: `Your trial team runs a property graph and wants "systolic blood pressure" to mean one thing at every site. Property graphs have no standard ontology language, and databases such as Neo4j do not run OWL reasoning.\n\nThe modelling work still applies. Write the ontology down, then decide how each part reaches the graph. The model here is simplified, not StudyBuilder's own.` },
        { title: 'What maps cleanly', kind: 'Mapping', drop: 'map', add: 'lE lP mE mP', code: 'ont', focus: '5', state: 'mE:new mP:new cE:active cP:active lE:found lP:found',
          body: `Classes become node labels. Links between things become relationship types. Plain values become properties, and relationships can have properties too.\n\nA subclass becomes a second label. The OpenStudyBuilder guide names this option: \`:Concept:Activity\`. Here an activity is something done or measured in a trial. Something has to make sure that both labels are written.` },
        { title: 'Enforce the shape on write', kind: 'Prefer', drop: 'top bot cE cP lE lP', add: 'ana sre plat inv e1 e2 bad', code: 'type', focus: '2,6-7', state: 'inv:out bad:out ana:active sre:active',
          tags: [['inv', 'write rejected', { dy: 72, tone: 'good' }]],
          body: `A **graph type** is a schema for a property graph, an idea from the GQL standard. In Neo4j Enterprise Edition it became generally available in release 2026.06.\n\nLine 2 rejects an activity without the \`Concept\` label. Lines 6 and 7 stop a trial site from joining a group of measurements. An RDFS domain would have made it a concept.` },
        { title: 'What you lose', near: 'plat', kind: 'Trade-off', drop: 'inv', add: 'inf', code: 'ont', focus: '6-7', state: 'inf:out plat:out e1:hot e2:hot',
          tags: [['plat', 'systolic is in here too', { dx: 30, dy: 76, tone: 'bad' }]],
          body: `Nothing derives new facts. Ask for all vital signs and you get the direct members, such as heart rate. Systolic pressure is missing, because nobody stored that link. No transitive edge, no inverse, no automatic classification, no contradiction found by logic.\n\nYou also lose global identifiers. A label called \`Activity\` in two databases is the same word, with nothing to say it is the same concept.` },
        { title: 'Put the rules in queries', kind: 'Prefer', drop: 'inf', code: 'query', focus: '2-5', state: 'ana:found e1:hot e2:hot plat:found sre:active', run: 'ana sre plat',
          body: `Most useful inference has a query form. Transitive becomes a variable-length path, so systolic pressure is found under vital signs. An inverse is the same edge read backwards.\n\nThe risk is that each team writes its own version. Keep these as shared, tested queries, or run a job that writes the derived edges and marks them.` },
        { title: 'Avoid: the ontology on a wiki', kind: 'Avoid', drop: 'ana sre plat', add: 'doc a1 a2 g d0 d1 d2', code: 'type', state: 'doc:out d0:out d2:hot d1:hot g:found',
          tags: [['g', 'two spellings', { dy: 72, tone: 'bad' }]],
          body: `The model was drawn once, on a page. The trial import followed it. The lab import was written a year later from memory.\n\nNow the graph has two labels for one idea, and a query for activities misses the lab's measurements. A graph type alone does not help here: it leaves labels it does not mention unconstrained.` },
        { title: 'One source, generated outputs', kind: 'Prefer', drop: 'doc a1 a2', add: 'git ci o1 o2 n1 k1 k2 k3', code: 'type', focus: '1', state: 'k1:new k2:new k3:hot git:found', run: 'git ci o1 g',
          body: `Keep the model in version control. Generate the graph type, the loader mappings and the schema text in your text-to-query prompt from it, so pipelines, database and LLM agree.\n\nMove to RDF when you need formal inference or have to share meaning with other organisations.`,
          facts: { title: 'On a property graph you', rows: [['Labels, types, values', 'map directly', 'keep'], ['Endpoint and key rules', 'graph type', 'keep'], ['Transitive, inverse', 'write queries', 'rebuild', true], ['Global identifiers', 'add a uri property', 'rebuild'], ['Open-world logic', 'use RDF', 'lose']] } },
      ],
      quiz: { q: 'A Neo4j team needs nested group membership and strict write checks. They do not exchange data outside the company. What do you recommend?', options: ['Graph type plus a shared path query', 'Move to RDF with an OWL DL reasoner', 'Keep the rules on a reviewed wiki page', 'Export to OWL and validate each night'], answer: 0, why: 'A path query covers the one inference they need, and the graph type rejects bad writes. A second stack would add cost without answering a question they have.' },
      sources: [['OpenStudyBuilder: node label or property?', 'https://gitlab.com/Novo-Nordisk/nn-public/openstudybuilder/OpenStudyBuilder-Solution/-/blob/main/documentation-portal/docs/guides/architecture/mdr_data_architecture.md'], ['gdotv: ontology engineering on RDF and property graphs', 'https://gdotv.com/blog/ontology-modelling-rdf-property-graphs/'], ['Neo4j: graph types', 'https://neo4j.com/docs/cypher-manual/current/schema/graph-types/'], ['Neo4j: graph types compared with RDF and SHACL', 'https://neo4j.com/blog/developer/neo4j-graph-type-a-pragmatic-comparison-with-the-rdf-shacl-world/']],
    },
  ],
};
