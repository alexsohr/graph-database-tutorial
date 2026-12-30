export const cases = [
  {
    id: 'blast-radius', title: '1. Blast radius',
    brief: `A platform team runs 1,400 services in three AWS accounts and one Google Cloud project. During incidents, engineers ask what a failing component will take down, and which team to call. Today the answer comes from a spreadsheet and from memory.

You have been asked to design a dependency graph that an on-call engineer can trust at three in the morning.`,
    constraints: ['Answers in under two seconds, for chains up to six hops', 'Dependencies change on every deploy, about 300 times a day', 'Sources disagree: Terraform state, Kubernetes, distributed traces', 'It must work while part of the estate is down', 'Two engineers to build and run it'],
    decisions: [
      { q: 'What do you load first?', options: [
        { t: 'Every resource from every cloud API, then work out the questions once the data is in', ok: false, why: 'You spend months on security groups and log buckets no incident question uses. The graph is large, stale and hard to trust.' },
        { t: 'Services, datastores, queues and teams, with the calls and ownership between them', ok: true, why: 'This answers the two real questions, what breaks and who to call. More resource types join when a question needs them.' },
        { t: 'Only the network topology, because every dependency has to cross the network', ok: false, why: 'Reachability shows what could talk, not what does. Blast radius would include almost everything in a VPC.' },
      ] },
      { q: 'Terraform says A depends on B. Traces have not shown a call in 30 days. How do you store it?', options: [
        { t: 'Trust traces and delete the edge, since observed behaviour beats configuration', ok: false, why: 'A failover path or a monthly job is quiet until the day it matters. Deleting it hides a real dependency.' },
        { t: 'Trust Terraform and ignore traces, since declared state is the source of truth', ok: false, why: 'You miss undeclared calls, which are the ones that surprise people in incidents.' },
        { t: 'Create one edge type per source, so that each tool owns its own view', ok: false, why: 'Every query must now union several types, and new sources change every query.' },
        { t: 'Keep one `DEPENDS_ON` edge with its sources and a last-seen time for each', ok: true, why: 'Queries stay simple, and the reader sees that a link is declared but quiet. Conflict becomes information.' },
      ] },
      { q: 'How should the impact query run?', options: [
        { t: 'Walk `DEPENDS_ON` in reverse from the failed node, with a hop limit', ok: true, why: 'Impact flows against the dependency arrow. Returning the path lets the engineer check the reasoning, and the bound protects latency.' },
        { t: 'Walk `DEPENDS_ON` forward from the failed node until there are no more edges', ok: false, why: 'That lists what the failed node needs. It is the root-cause direction, not the impact direction.' },
        { t: 'Precompute the full list of affected services for each node every night', ok: false, why: 'With 300 deploys a day the answer is wrong by lunchtime, and it cannot show the route.' },
      ] },
      { q: 'A shared logging service is called by 1,300 services. Every impact query passes through it. What do you do?', options: [
        { t: 'Remove the logging service from the graph so that it stops distorting results', ok: false, why: 'Nobody can ask about logging outages any more, and one day logging will be the outage.' },
        { t: 'Mark each dependency as hard or soft, and follow only hard ones by default', ok: true, why: 'A service that keeps working without logging is not in the blast radius. The model now states that, and the hub stops flooding results.' },
        { t: 'Limit every traversal to two hops so that the hub cannot spread the result', ok: false, why: 'You cut real chains of three and four hops, which are the ones people cannot work out alone.' },
      ] },
      { q: 'Where does it run?', options: [
        { t: 'In the main production cluster next to the services it describes', ok: false, why: 'The incident that you need it for can take it down as well.' },
        { t: 'In a self-managed graph cluster across several regions, with custom failover', ok: false, why: 'It is resilient on paper. Two engineers would spend their time running the cluster.' },
        { t: 'In a managed service in its own account, with an export elsewhere', ok: true, why: 'The failure domain is separate, the running cost suits a small team, and the export still answers questions if the service is out.' },
      ] },
    ],
    solution: `Model four node types, \`Service\`, \`Datastore\`, \`Queue\` and \`Team\`, joined by \`DEPENDS_ON\` and \`OWNS\`. Every node has a stable id built from cloud, account and resource name, with a uniqueness constraint. Each \`DEPENDS_ON\` edge carries its sources, a last-seen time per source, and whether the dependency is hard or soft.

Ingestion is event-driven where possible. A deploy event triggers a refresh for that service, and a trace job adds observed calls in batches. A nightly reconciliation compares the graph with each source and closes links that no source supports. Writes use \`MERGE\` on keys, so any job can be replayed.

The impact query starts at the failed node, follows hard dependencies in reverse with a hop limit, and returns the shortest route to each affected service with the owning team. The interface shows the age of the evidence for each edge, because an engineer needs to know when to doubt it.

The main trade-off is accuracy against effort. Deciding hard or soft needs a default and a review by service owners. Start with a rule, for example that calls to telemetry are soft, and let teams correct it. Expect the first incidents to expose wrong edges, and give people a quick way to report them.

The design would change if the estate were small and stable, where recursive SQL over one table is enough. It would also change if you needed to know what the graph looked like at the time of an old incident. Then you add validity intervals to edges and accept that every query must filter on time.`,
  },
  {
    id: 'effective-access', title: '2. Effective access',
    brief: `A security team must answer who can read each production secret, and through which route. Access comes from users, groups, SSO permission sets, roles that assume other roles, and resource policies, over 220 AWS accounts.

An auditor will take the output as evidence, and an incident responder will use it when a credential leaks.`,
    constraints: ['Policies include explicit denies, conditions and organisation-level limits', 'Role chains cross accounts', 'Auditors need the state on a given date', 'A false "no access" is worse than a false "access"', 'The graph itself is a map for an attacker'],
    decisions: [
      { q: 'How do you represent a policy statement?', options: [
        { t: 'As a node with effect and conditions, linked to principal and resource', ok: true, why: 'A statement has several participants and its own conditions. As a node it can be cited in the evidence and compared between dates.' },
        { t: 'As a `CAN_ACCESS` edge from principal to resource, computed at load time', ok: false, why: 'The edge drops the reason. Neither the auditor nor the responder can see which policy to change.' },
        { t: 'As a JSON property on the role, parsed by the application when it is needed', ok: false, why: 'The database cannot traverse it, so every question becomes a scan with parsing in code.' },
      ] },
      { q: 'How do you handle explicit deny and conditions?', options: [
        { t: 'Leave them out at first, because allow statements cover most of the access', ok: false, why: 'Results are wrong in a way nobody can see. Reviewers will find a denied user in the report and stop trusting it.' },
        { t: 'Drop any path that touches a condition, since it cannot be decided offline', ok: false, why: 'That reports "no access" for people who do have it when the condition holds. This is the costly mistake.' },
        { t: 'Traverse for candidate paths, then evaluate denies and mark conditions as open', ok: true, why: 'The graph finds routes, and policy logic decides them. Paths that depend on runtime context are reported as conditional.' },
        { t: 'Encode the entire IAM evaluation logic as one recursive graph query', ok: false, why: 'It becomes unreadable and hard to test, and it falls behind each time the cloud provider extends the policy language.' },
      ] },
      { q: 'What is the right query for "who can read this secret?"', options: [
        { t: 'Start from every user, expand all their roles, and keep those that reach the secret', ok: false, why: 'It explores the access of everyone to answer a question about one resource.' },
        { t: 'Start from the secret and walk back through statements and roles to principals', ok: true, why: 'One indexed start point and a narrow search. Role chains are a variable-length step in the middle.' },
        { t: 'Run a shortest path from the secret to each user, one query per user', ok: false, why: 'Shortest hides the other routes. Closing one path would leave the rest open and unreported.' },
      ] },
      { q: 'How do you support "on a given date"?', options: [
        { t: 'Restore a database backup from that date whenever an auditor asks', ok: false, why: 'It works, slowly, for one date. Comparing two dates or finding when access began is impractical.' },
        { t: 'Copy the full graph into a new database each day and keep all of them', ok: false, why: 'Storage grows with mostly identical copies, and a question over time must query hundreds of databases.' },
        { t: 'Rely on the cloud audit log, since it records each policy change', ok: false, why: 'The log holds changes, not state. You would rebuild the graph from it for each question.' },
        { t: 'Put valid-from and valid-to on statements and memberships, and filter by date', ok: true, why: 'One graph answers now, then, and what changed. The cost is that every query needs the time filter, so put it in shared templates.' },
      ] },
      { q: 'Who may query this graph?', options: [
        { t: 'A small group through reviewed query templates, with every query logged', ok: true, why: 'The graph shows the best attack routes in the company. Templates cover the common questions and the log shows misuse.' },
        { t: 'Every engineer with read access, because openness speeds up clean-up work', ok: false, why: 'One compromised laptop gives an attacker the shortest route to each secret.' },
        { t: 'Nobody directly, with a weekly PDF report sent to the security leads', ok: false, why: 'A leaked credential cannot wait for the weekly report, so responders go back to manual work.' },
      ] },
    ],
    solution: `The nodes are principals, groups, roles, policy statements, resources and accounts. \`MEMBER_OF\` and \`CAN_ASSUME\` carry the chain, and statements link to what they allow or deny. Memberships, trust links and statements have validity dates.

The work has two stages. A traversal starts at the resource and walks back to find every principal with a possible route. A policy evaluator then takes each candidate and applies denies, permission boundaries and organisation limits. It returns allowed, denied or conditional, with the statements that decided it. The graph gives you recall and the evaluator gives you precision.

Do not let your own evaluator be the only judge. Sample its results against the cloud provider's policy simulation and access analysis tools, and track the disagreement rate. A difference is a bug in your model or a policy feature you do not handle yet.

Wildcards need care. Expanding \`*\` into an edge per resource creates very large fan-out. Store the pattern on the statement, and expand it at query time against the one resource you are asking about.

The trade-off is freshness against completeness. Event-driven updates catch policy changes quickly, and a daily full crawl catches what events missed. State the age of the data in each report.

If the company had one account and a few dozen roles, the provider's own tools would be enough. If the question moved from review to real-time authorisation, you would need a dedicated authorisation service. This graph is for analysis and should not sit in the request path.`,
  },
  {
    id: 'fraud-rings', title: '3. Fraud rings',
    brief: `A payment company loses money to rings: groups of accounts that share devices, cards, addresses and phone numbers, then cash out together. The current rules score each transaction alone and miss them.

There are 60 million accounts and 900 payments per second at peak. The fraud team wants the graph to help both the live decision and the investigators.`,
    constraints: ['The live decision has 80 ms in total, and the graph gets 25 ms of it', 'Blocking a good customer is expensive', 'Some identifiers are shared by thousands of innocent people', 'Investigators must be able to explain each block', 'Payment data stays in the existing relational system'],
    decisions: [
      { q: 'How do you model a shared device?', options: [
        { t: 'As a `SHARES_DEVICE` edge between each pair of accounts that used it', ok: false, why: 'A device used by 1,000 accounts produces about 500,000 edges, and you lose when each account used it.' },
        { t: 'As a `deviceId` property on the account, matched at query time', ok: false, why: 'Each lookup is a value join. It also allows only one device unless you store a list, which is worse to query.' },
        { t: 'As a `Device` node, with a dated `USED` edge from each account', ok: true, why: 'Edges grow with use, not with pairs. The device can be scored and blocked, and the dates show whether use overlapped.' },
      ] },
      { q: 'A university network address links 9,000 accounts. What do you do with it?', options: [
        { t: 'Weigh identifiers by rarity, and stop expanding above a degree limit', ok: true, why: 'A rare shared card says much and a campus address says little. The limit also protects latency.' },
        { t: 'Keep it as it is, because more links give the model more to learn from', ok: false, why: 'Thousands of students merge into one ring. False blocks rise and expansion blows the latency budget.' },
        { t: 'Remove network addresses from the model, since they are too noisy to use', ok: false, why: 'A small hosting range shared by six new accounts is a strong signal, and you would lose it.' },
      ] },
      { q: 'What does the live path ask the graph?', options: [
        { t: 'Run community detection around the account and return the size of its ring', ok: false, why: 'A whole-graph algorithm does not fit in 25 ms, and its result varies with load.' },
        { t: 'Read precomputed ring features, plus a one-hop check on new links', ok: true, why: 'The heavy work is done offline. The small check covers links made since the last run, with a known cost.' },
        { t: 'Expand four hops from the account and count the known fraudsters found', ok: false, why: 'The median may be fine, but the tail is set by the busiest device. Payments will time out at peak.' },
        { t: 'Nothing. Keep the graph for investigators and leave the live rules alone', ok: false, why: 'It is safe, but the ring keeps cashing out until someone opens a case.' },
      ] },
      { q: 'Which algorithm finds candidate rings offline?', options: [
        { t: 'PageRank over accounts, treating the highest scores as the ring leaders', ok: false, why: 'Centrality ranks influence. It does not tell you which accounts belong together.' },
        { t: 'Shortest paths between all pairs of accounts that were already confirmed as fraud', ok: false, why: 'It costs a lot and only looks around known cases, so new rings stay unseen.' },
        { t: 'Connected components on strong links, then community detection in the large ones', ok: true, why: 'Components are cheap and easy to explain. Community detection splits the few that grew too large.' },
      ] },
      { q: 'A new account joins a ring of 14, of which 3 are confirmed fraud. What should happen?', options: [
        { t: 'Block the whole ring at once, before the rest of the accounts can cash out', ok: false, why: 'Membership is evidence, not proof. A family sharing a tablet would be locked out.' },
        { t: 'Raise the score, ask for step-up checks, and open one case for the ring', ok: true, why: 'The response matches the evidence. Investigators see the shared devices and cards together and can decide on the group.' },
        { t: 'Do nothing until the new account itself makes a suspicious payment', ok: false, why: 'That is the old rule set. The graph saw the risk early and nobody used it.' },
      ] },
    ],
    solution: `Accounts, cards, devices, addresses and phone numbers are nodes. Dated \`USED\` edges connect accounts to identifiers. Payments stay in the relational system, and the graph stores only aggregated \`PAID\` links between accounts when a question needs them.

There are two paths. Offline, a job projects strong links into an analytics engine, drops identifiers above a degree limit, runs connected components, and splits oversized components with community detection. It writes ring id, size, share of confirmed fraud and age to a key-value store. Online, the decision service reads those features by account id and runs one bounded graph query for links created since the last run.

Give the online graph call its own timeout, with a fallback to the last known features. The payment must never wait for a slow device lookup. Record the degree cap and weights with each score, so that you can explain a decision months later.

The investigator view starts from the ring and shows the shared identifiers as evidence. Decisions flow back as labels on accounts and on identifiers. That feedback matters more to quality than a more advanced algorithm.

The trade-off is recency against stability. Shorter offline cycles catch rings sooner and change ring ids more often, so keep a mapping from old ring ids to new ones. Measure success as fraud caught at a fixed false-positive rate, against the existing rules.

If the volume were a tenth of this and the data already lived in a database with graph queries, one engine for both paths would be simpler. If rings adapted by avoiding shared identifiers, you would add behavioural similarity as a separate and weaker edge type.`,
  },
  {
    id: 'catalogue', title: '4. Recommendations',
    brief: `A retailer has 8 million products and 40 million customers. The product team wants "bought together" and "similar to this" on each product page, with a reason shown to the customer.

A first version worked in the demo. In production, pages with popular products time out, and customers see phone chargers recommended with everything.`,
    constraints: ['p95 of 100 ms per product page', 'A few products appear in millions of orders', 'New products have no purchase history', 'Stock and price change by the minute', 'Each recommendation needs a short reason'],
    decisions: [
      { q: 'The query goes product, orders, other products. It times out on the phone charger. What is the main fix?', options: [
        { t: 'Move to larger instances with more memory, so that the whole graph is cached', ok: false, why: 'Each request still touches millions of edges. You buy time until the next popular product.' },
        { t: 'Precompute a capped `BOUGHT_WITH` list per product and read it', ok: true, why: 'The page reads about 20 edges whatever the popularity. The two-hop work happens once per refresh.' },
        { t: 'Add an index on order date so that the traversal can skip the older orders', ok: false, why: 'It helps a little. A popular product still has very many recent orders to expand.' },
        { t: 'Put a random `LIMIT` on orders before the second hop of the traversal', ok: false, why: 'Latency improves, but results change per request and rare good pairs vanish. Sampling belongs in the offline job.' },
      ] },
      { q: 'Why does the charger appear everywhere, and what fixes it?', options: [
        { t: 'It is popular. Score each pair against what chance would predict', ok: true, why: 'Raw counts reward popularity. Lift or a similar measure rewards pairs that belong together. Add a minimum count to avoid noise.' },
        { t: 'It is popular. Keep a manual list of products that must never be recommended', ok: false, why: 'The list never ends, and the charger is the right answer on a phone page.' },
        { t: 'The data is old. Use only the orders of the last seven days in the counts', ok: false, why: 'Popular items are popular this week too. You mostly lose signal for slow sellers.' },
      ] },
      { q: 'Category, brand and colour: how do you model them?', options: [
        { t: 'All three as nodes, so that similar products are always two hops apart', ok: false, why: '`Colour: black` becomes a supernode with a million links, and sharing a colour says almost nothing.' },
        { t: 'All three as properties, to keep the graph small and the traversals short', ok: false, why: 'Category is a hierarchy that you roll up and browse. As text, you cannot traverse it.' },
        { t: 'Category and brand as nodes, and colour as a property to filter on', ok: true, why: 'The first two are traversed and have their own data. Colour is only ever a filter.' },
      ] },
      { q: 'How do you recommend for a product launched this morning?', options: [
        { t: 'Leave the panel empty until enough orders have arrived to compute pairs', ok: false, why: 'New products never get exposure, so they collect history slowly.' },
        { t: 'Show the top sellers in the shop, since these are safe for any customer', ok: false, why: 'It is the charger problem again, without a reason you could show.' },
        { t: 'Use embedding similarity and shared category, then switch as orders arrive', ok: true, why: 'Content signals work from the first minute. Blend by evidence count so that the change is gradual.' },
      ] },
      { q: 'Where do live stock and price belong?', options: [
        { t: 'On product nodes in the graph, updated by a stream from the stock system', ok: false, why: 'Popular nodes become write hot spots, and you maintain a second copy of volatile data.' },
        { t: 'In their own service, joined after the graph returns its candidates', ok: true, why: 'The graph holds slow-changing relationships. Fetch 40 candidates, drop those out of stock, show 8.' },
        { t: 'In the nightly job, so that the list holds only products that can be bought', ok: false, why: 'By noon the page offers items that sold out at nine.' },
      ] },
    ],
    solution: `Split the system into an offline part that thinks and an online part that reads. The offline job counts product pairs in the warehouse, where orders already live. It scores each pair by lift with a minimum count, keeps the best 40 per product, and writes them as \`BOUGHT_WITH\` edges with score and count. Orders themselves do not need to be in the serving graph.

The serving graph holds products, categories, brands and compatibility, plus the capped edges. A page request reads the capped list, adds content-based candidates if evidence is thin, filters by stock and price from their own services, and returns the best few.

The reason comes from the edge. "Often bought with this phone" comes from \`BOUGHT_WITH\`, and "fits this model" from \`COMPATIBLE_WITH\`. Compatibility is the edge type a pure similarity model cannot give you, so it deserves clean product data.

Capping loses the long tail and makes reads predictable. Precomputing loses minutes or hours of freshness, which matters little for buying patterns. Monitor the maximum degree by type, so that a new hub shows up before customers feel it.

Ask whether a graph is needed at all. If the only feature were a capped list per product, a key-value store would do it for less. The graph earns its place through compatibility chains, category roll-ups and reasons that combine several links. If those are not on the roadmap, choose the simpler design and say so in the review.`,
  },
  {
    id: 'pharma', title: '5. Regulated data',
    brief: `A pharmaceutical company must combine product, substance, trial and safety data from eleven systems and two acquired companies. The same substance has different codes and names in each. Regulators ask how a number was derived.

Each year the company joins more sources and exchanges data with partners and authorities. A previous project built one big relational model and stopped after 18 months.`,
    constraints: ['Meaning must be shared with outside parties', 'Industry terminologies must be used, some of them licensed', 'Every fact needs its source and date', 'Missing data must be told apart from wrong data', 'Source systems stay in place'],
    decisions: [
      { q: 'Which data model is the integration layer?', options: [
        { t: 'A property graph, because the developers know it and the traversals are fast', ok: false, why: 'It works inside one team. Global identity, shared terms and exchange with partners all become your own conventions.' },
        { t: 'RDF with a small ontology, because meaning must cross companies', ok: true, why: 'IRIs give shared identity, published terminologies can be used as they are, and sources merge without one schema for all.' },
        { t: 'A new relational master model, because regulators are used to seeing tables', ok: false, why: 'This is the design that stopped after 18 months. Each new source reopens the central schema.' },
        { t: 'A vector index over all of the records, because names differ between systems', ok: false, why: 'Similarity can suggest matches. It cannot state that two codes are the same substance, or prove it later.' },
      ] },
      { q: 'How do you start the ontology?', options: [
        { t: 'Import the main industry ontologies in full, then map every source to them', ok: false, why: 'You inherit very many classes you never query, slow reasoning, and version conflicts between them.' },
        { t: 'Hold workshops until all eleven system owners agree on a complete model', ok: false, why: 'Agreement on everything never arrives. This is how the last project spent its budget.' },
        { t: 'Take ten competency questions for one use case and reuse terms', ok: true, why: 'The scope is testable, and the reused terms keep you compatible. The next use case extends the core.' },
      ] },
      { q: 'Two systems hold what looks like the same substance. How do you link them?', options: [
        { t: 'Assert `owl:sameAs` as soon as the names match, so that the facts combine', ok: false, why: 'A salt and its base can share a common name. Every fact about one becomes true of the other, including doses.' },
        { t: 'Record a mapping with its evidence, and promote it once reviewed', ok: true, why: 'The records stay apart until someone accountable agrees. A wrong mapping can be withdrawn without untangling merged data.' },
        { t: 'Choose one system as the master and overwrite the codes in the other ones', ok: false, why: 'The original code is lost, and with it the link back to the source that a regulator will ask for.' },
      ] },
      { q: 'A trial arm must have a dose with a unit. How do you enforce it?', options: [
        { t: 'An OWL restriction that says every arm has at least one dose', ok: false, why: 'Under the open world assumption, a missing dose is unknown, not an error. The reasoner reports nothing.' },
        { t: 'An `rdfs:domain` on the dose property that points at the arm class', ok: false, why: 'Domain infers that anything with a dose is an arm. It does not require an arm to have a dose.' },
        { t: 'A check in each of the eleven loading jobs, before the data is written', ok: false, why: 'Eleven versions of one rule will drift apart, and nobody can show a regulator a single definition.' },
        { t: 'A SHACL shape that is run on each load, with its report stored as evidence', ok: true, why: 'SHACL checks the data that is present and reports each failure. One shape is both the rule and its documentation.' },
      ] },
      { q: 'How do you record source and date for each fact?', options: [
        { t: 'Put each source delivery in its own named graph, and describe that graph', ok: true, why: 'Provenance is stated once per delivery and works in SPARQL 1.1. Use an n-ary node where one fact needs its own evidence.' },
        { t: 'Add source and date properties to every subject in the integrated graph', ok: false, why: 'A substance described by three systems has three sources and three dates, with no way to tell which goes with which fact.' },
        { t: 'Keep the load logs and join them to the facts when an auditor asks', ok: false, why: 'Logs describe jobs. Going from one triple back to a log line is guesswork after a year.' },
      ] },
    ],
    solution: `The integration layer is RDF, with a small core ontology for product, substance, trial, organisation and adverse event. It reuses published terms where they fit, and links to external terminologies by IRI. Check the licence of each terminology before you store or redistribute its content.

Sources stay where they are. Each delivery is mapped to RDF and loaded into its own named graph, with source, time and mapping version recorded. Nothing is overwritten. A curated graph holds the approved identity links, and queries choose whether to include unreviewed mappings.

Keep the three layers apart. The ontology says what terms mean and allows light inference, within a profile your engine handles at this scale, such as OWL 2 RL for rules over instances or EL for large class hierarchies. SHACL shapes say what a complete record looks like for a purpose. Mappings say how codes correspond. Each has an owner and its own release cycle.

Missing and wrong data are separate results. A shape reports a missing dose. An inconsistency, for example a substance in two disjoint classes, comes from the reasoner. A field that a source never provides is recorded as not supplied, so that it is not chased each month.

The trade-off is skill and pace. RDF and SPARQL take longer to learn, so give application teams an API or a property graph view built from the curated graph. Direction matters here: the RDF layer is the authority and the view can be rebuilt.

If this were one company with one product line and no exchange, a property graph with firm naming rules would be faster to deliver. If partners only wanted a fixed file, a mapping from the warehouse might do. The ontology pays off through reuse across sources and years, so measure how long the twelfth source takes compared with the first.`,
  },
  {
    id: 'policy-graphrag', title: '6. Policy GraphRAG',
    brief: `A bank wants an assistant for 30,000 internal policy documents. Staff ask things like "can I approve this supplier if the contract is under the limit but the vendor is in a new country?" The answer needs a rule, its exception, and the version in force.

The existing vector RAG finds the main rule and misses the exception. Some documents, such as investigation procedures, are restricted.`,
    constraints: ['No answer, citation or hint may reveal a restricted document', 'Answers cite the clause and version in force', 'About 200 documents change each month', 'Wrong advice has regulatory consequences', 'The vector system stays available as a baseline'],
    decisions: [
      { q: 'What goes in the graph?', options: [
        { t: 'Everything an LLM can extract, with open entity and relationship types', ok: false, why: 'You get thousands of relationship types that nobody can query, and extraction errors that nobody can review.' },
        { t: 'Clauses, versions and terms, with typed links such as exception', ok: true, why: 'These links are what vector search misses. The set is small enough to check, and many can be parsed from numbering and references.' },
        { t: 'One node per document, joined by a similarity score to the closest documents', ok: false, why: 'This stores what the vector index already knows. The exception is still not marked as an exception.' },
      ] },
      { q: 'How should a question be answered?', options: [
        { t: 'Let the LLM write free Cypher against the graph for each question', ok: false, why: 'Most questions start from wording, not from known ids. Generated queries miss, or return nothing with confidence.' },
        { t: 'Summarise communities in advance, and answer from the summaries', ok: false, why: 'Summaries blur the exact wording and the clause number, which are what the answer must cite.' },
        { t: 'Raise the number of retrieved chunks until the exceptions appear', ok: false, why: 'Sometimes it works. Prompts grow, noise grows, and nothing says which chunk overrides which.' },
        { t: 'Find clauses by hybrid search, then follow exceptions, definitions and versions', ok: true, why: 'Search finds the way in, and typed edges bring the clauses that change the answer. Both steps can be tested alone.' },
      ] },
      { q: 'Where do you enforce document permissions?', options: [
        { t: 'In every retrieval step, using groups from the verified user token', ok: true, why: 'Vector search and each hop drop what the user cannot read. Restricted text never reaches the prompt, the trace or the citations.' },
        { t: 'In the system prompt, with a clear rule not to reveal restricted content', ok: false, why: 'The model has already read it. A prompt is an instruction, not an access control.' },
        { t: 'After generation, by removing citations the user has no right to open', ok: false, why: 'The answer was still shaped by the restricted text, so it leaks through the wording.' },
      ] },
      { q: 'A visible clause has an exception in a restricted document. What does the assistant say?', options: [
        { t: 'Answer from the visible clause alone and say nothing about the gap', ok: false, why: 'The advice may be wrong and looks complete. Here that has regulatory consequences.' },
        { t: 'Say that a restricted exception exists, and name the document that holds it', ok: false, why: 'The title alone can reveal an investigation. The constraint covers hints as well.' },
        { t: 'Answer, with the same referral to policy owners on every reply', ok: true, why: 'Because the wording never varies, it reveals nothing. Policy owners should also flag such clauses, so that they can publish a safe pointer.' },
      ] },
      { q: 'What proves it is ready?', options: [
        { t: 'A pilot group that rates the answers as helpful over a four-week period', ok: false, why: 'Users cannot tell when an exception is missing. Helpful and wrong look the same to them.' },
        { t: 'A labelled question set, scored on evidence against vector RAG', ok: true, why: 'It shows whether the exceptions are found, and where the graph adds nothing. Add leak tests with low-privilege users.' },
        { t: 'A high score on a public multi-hop benchmark from the research literature', ok: false, why: 'Public questions do not contain your exceptions, versions or permissions.' },
      ] },
    ],
    solution: `The graph has \`Document\`, \`Version\`, \`Clause\`, \`Term\` and \`Group\` nodes. Typed links carry the logic: \`EXCEPTION_TO\`, \`SUPERSEDES\`, \`DEFINES\`, \`REFERS_TO\` and \`READABLE_BY\`. Structure and references come from a parser. The LLM only proposes the links that wording implies, against the closed list, and policy owners review the exceptions.

At question time, take the groups from the user token. Run hybrid search over clauses in force, with the permission filter applied. Then expand one or two hops along exception, definition and reference links, with the same filter on each node. Rerank, assemble the clauses with their version and role, and ask the model to cite each claim. If evidence is thin, it says so and names the policy owner to contact.

Permissions must be fresh. Sync group membership and document rights on change, and fail closed if the sync is stale. Caches, traces and evaluation logs hold clause text too, so they need the same rules. Avoid summaries across documents with different readers, since one summary can carry restricted content to everyone.

Updates are per document. A new version adds clauses, closes the old version and re-runs extraction for that document only. Links from other documents to replaced clauses go on a review list.

The trade-off is review effort. Human checks on exception links slow the first load, and they are the reason the answers can be trusted. Start with the policy area that causes the most questions.

Keep vector RAG for simple lookups and as the baseline. If the labelled set shows that few questions need an exception or a version, improve chunking and reranking and drop the graph. If questions turn into decisions, such as approve or reject, encode those rules in a rules engine and let the assistant explain the result.`,
  },
  {
    id: 'agent-memory', title: '7. Agent memory',
    brief: `A support agent for a cloud platform works with the same customers for years. It should remember that a customer moved from one region to another, who owns which system, and what was promised. Today it stores conversation summaries in a vector index.

It retrieves "runs in Frankfurt" and "moved to Dublin" together and picks one at random. It once told one customer about another customer's outage.`,
    constraints: ['Facts change, and old facts still explain old decisions', 'Strict separation between customers', 'Customers can ask for their data to be deleted', 'Memory lookup under 300 ms', 'The agent and people can both be wrong'],
    decisions: [
      { q: 'A customer says they moved from Frankfurt to Dublin. What do you write?', options: [
        { t: 'Overwrite the region on the customer, so that there is only one value to retrieve', ok: false, why: 'The conflict is gone, and so is the reason for last year\'s design. You also cannot undo a misheard statement.' },
        { t: 'Add the new fact beside the old one, and let the model compare their timestamps', ok: false, why: 'This is what happens today in another store. The model gets two answers and no rule.' },
        { t: 'Close the old fact with an end date, add the new one, and link the message', ok: true, why: 'Now has one answer, last year has another, and each can be traced to what was said.' },
      ] },
      { q: 'The move happened in May, and the customer mentions it in July. Which times do you store?', options: [
        { t: 'When it was true, and separately when the system learned it', ok: true, why: 'You can answer where they ran in June, and also why the agent said Frankfurt in June. Mistakes and late news look different.' },
        { t: 'The time of the message only, since that is the one you can prove', ok: false, why: 'June incidents would be linked to Frankfurt, although the workload was already in Dublin.' },
        { t: 'The time of the move only, since that is what the customer cares about', ok: false, why: 'You cannot explain a wrong answer given in June, because the record says the agent already knew.' },
      ] },
      { q: 'How does the agent decide what enters memory?', options: [
        { t: 'It stores each message as facts straight away, so that nothing is ever lost', ok: false, why: 'Guesses, jokes and quoted text turn into facts. Injected instructions can be stored and replayed later.' },
        { t: 'It writes when it judges something to be important, with a free-form note', ok: false, why: 'Notes do not share a structure, so conflicts between them cannot be found.' },
        { t: 'A person approves each fact before it can be used in any conversation', ok: false, why: 'It is safe and does not scale. The queue grows and the agent forgets for days.' },
        { t: 'Raw messages are kept, and a separate step extracts facts to a schema with checks', ok: true, why: 'The raw record allows re-extraction. The schema makes conflicts visible, and risky types can wait for confirmation.' },
      ] },
      { q: 'How do you keep customers apart?', options: [
        { t: 'A customer id on each node, with a rule in the prompt to use only that id', ok: false, why: 'The model can be wrong or be talked out of it. This is how the leak happened.' },
        { t: 'A graph or partition per customer, chosen by the server from the session', ok: true, why: 'No query can cross the boundary, because the other data is not in scope. Deleting a customer is also simple.' },
        { t: 'A shared graph, plus a second model that checks answers for other customers\' data', ok: false, why: 'Detection after retrieval misses cases, adds latency, and has no reliable list to check against.' },
      ] },
      { q: 'What does the agent retrieve for a new question?', options: [
        { t: 'The full current graph of that customer, so that nothing relevant is missed', ok: false, why: 'After three years this fills the context with facts that do not matter, at a cost on every turn.' },
        { t: 'The last twenty messages, because recent context matters most in support', ok: false, why: 'The promise made in March is not there. That is the reason for having long-term memory.' },
        { t: 'Facts valid now, found by search and a short expansion, with dates and sources', ok: true, why: 'It is small and current. History is a separate tool that the agent calls when the question is about the past.' },
      ] },
    ],
    solution: `Memory has two layers. The first is the raw record of messages, tool results and tickets, stored as episodes and never edited. The second is a graph of facts taken from them: customers, systems, regions, people, commitments. Each fact links to the episodes that support it. The Zep and Graphiti work describes this structure and is a useful reference.

Facts carry two time ranges, when they were true and when the system believed them. A new statement goes through extraction, entity resolution inside that customer, and a conflict check against facts of the same type. For single-valued facts such as primary region, the old one is closed. For multi-valued ones such as contacts, both stay. The schema says which is which, so the model does not have to guess.

Every read and write runs in one customer scope, set by the server from the authenticated session. Product knowledge that applies to everyone lives in a separate read-only graph. Nothing moves from customer memory to the shared graph without review.

Retrieval combines search over facts with one or two hops around the systems in question, filtered to what is valid now. The prompt shows dates and sources, so the agent can say "you told us in July". Run extraction after the reply, and keep the recent messages in context to cover the gap.

Deletion covers episodes, facts, embeddings, caches and backups within their retention period. Test it. Support staff also need a screen to correct a fact, and the correction is an episode of its own.

The trade-off is complexity. If conversations are short and customers rarely return, a profile record with a few fields plus search over past tickets is enough. Move to the temporal graph when you can show wrong answers caused by changed facts, and use those cases as the evaluation set. Track how often the agent states an outdated fact, since that is the failure this design exists to stop.`,
  },
];
