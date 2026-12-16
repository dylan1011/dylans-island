/*
 * Dylan's Island · site content
 * ---------------------------------------------------------------
 * This is the ONE place to edit text on the site (resume, projects,
 * jobs, skills, education, about). The 3D island, the quick view,
 * the no-WebGL fallback, SEO tags and JSON-LD all read from it.
 * Run "npm run build" after editing. "npm test" checks the shape.
 */
var CONTENT = {
  "person": {
    "name": "Dylan Clement Butelho",
    "shortName": "Dylan Butelho",
    "title": "Software Engineer",
    "email": "dylanbutelho@gmail.com",
    "linkedin": "https://www.linkedin.com/in/dylanbutelho",
    "github": "https://github.com/dylan1011",
    "website": "https://dylanbutelho.vercel.app",
    "location": "United States (open to relocate)",
    "openTo": "Full-time SWE, AI/ML and DevOps roles in the US"
  },
  "summary": "Software Engineer and M.S. Computer Science graduate from Syracuse University (May 2026) with a B.E. in Information Technology from the University of Mumbai and over one year of professional experience across full-stack development, backend services, data pipelines, DevOps, AI agents and machine learning. Built and maintained healthcare software for claims and patient records in C# and .NET on SQL Server at Vervali Systems, with role-based access control, audit logging, and validation and cross-checks that cut defects reaching the client by about 22%. Built production web applications with TypeScript, React, Next.js and Supabase, Python and FastAPI REST APIs, LLM-powered AI agents, Docker environments and CI/CD pipelines at iConsult Collaborative, kept at 99.8% measured availability. Building a real-time trading and risk platform with a C++17 matching engine and Java 21 / Spring Boot microservices over gRPC. Built solo a LangGraph multi-agent RAG system with MCP and agent memory, evaluated on a fixed set with 500+ tests (28% fewer errors). Also built a C# / .NET data ingestion and comparison service, a Java SECS/GEM equipment simulator, and an alignment lab comparing SFT, PPO, DPO and GRPO in PyTorch, and trained ML models with 96.5% and 94% accuracy. Deploys on AWS and GCP with Docker and CI/CD. Focused on correct data, reproducible environments, versioned schemas, useful logs, and tests that fail for the right reasons, with ownership from requirements, design and data modeling through testing, deployment and production support. Uses Claude Code, Cursor and GitHub Copilot daily while reviewing and testing every change.",
  "competencies": [
    "Full-stack web development",
    "Backend development",
    "REST API design",
    "Microservices",
    "Distributed systems",
    "Event-driven architecture",
    "Event sourcing",
    "Data pipelines",
    "ETL",
    "Data validation and cross-checks",
    "Data integration",
    "AI agents",
    "Multi-agent systems",
    "Retrieval-augmented generation (RAG)",
    "LLM evaluation",
    "Machine learning",
    "Deep learning",
    "Computer vision",
    "LLM fine-tuning",
    "IoT",
    "Object-oriented design",
    "Data structures and algorithms",
    "Automated testing",
    "CI/CD",
    "DevOps",
    "Cloud deployment",
    "Reproducible environments",
    "Monitoring and troubleshooting",
    "Production support",
    "Root-cause analysis",
    "Security (access control, audit logging, security scanning)",
    "Software development lifecycle (SDLC)",
    "Code review",
    "Technical documentation",
    "Requirements gathering with non-technical stakeholders",
    "AI-assisted development"
  ],
  "domains": [
    "Healthcare software (claims, patient records, privacy and audit)",
    "Trading and risk systems",
    "Semiconductor equipment",
    "IoT sensor data",
    "eCommerce",
    "Retail recommendation"
  ],
  "skills": [
    {
      "g": "Languages",
      "k": "L",
      "c": "#f26b1d",
      "s": [
        "Python",
        "Java 21",
        "C++17",
        "C#",
        ".NET",
        "JavaScript",
        "TypeScript",
        "SQL",
        "PHP",
        "HTML",
        "CSS",
        "Bash and shell scripting",
        "Object-oriented programming"
      ]
    },
    {
      "g": "Backend & APIs",
      "k": "B",
      "c": "#6f5bd6",
      "s": [
        "FastAPI",
        "Flask",
        "Spring Boot 3",
        "Spring Cloud (Eureka, Config Server, API Gateway)",
        ".NET",
        "Entity Framework Core (EF Core)",
        "Node.js",
        "Express",
        "REST API design",
        "gRPC and Protocol Buffers",
        "Microservices",
        "Event sourcing",
        "JSON"
      ]
    },
    {
      "g": "Frontend",
      "k": "F",
      "c": "#e0457b",
      "s": [
        "React",
        "Next.js",
        "Supabase",
        "WordPress custom themes and plugins",
        "Java Swing",
        "JFreeChart",
        "Responsive design"
      ]
    },
    {
      "g": "AI Agents & LLMs",
      "k": "A",
      "c": "#d6336c",
      "s": [
        "Multi-agent systems",
        "LangGraph",
        "LangChain",
        "RAG",
        "MCP (Model Context Protocol)",
        "ReAct",
        "Tool calling",
        "ChromaDB",
        "Embeddings",
        "Agent memory (Mem0)",
        "LLM APIs (GPT-4o-mini)",
        "Evaluation sets",
        "Grounding checks",
        "Tracing"
      ]
    },
    {
      "g": "Machine Learning",
      "k": "M",
      "c": "#9b4ad6",
      "s": [
        "PyTorch",
        "TensorFlow",
        "Hugging Face",
        "scikit-learn",
        "OpenCV",
        "pandas",
        "Matplotlib",
        "CNNs",
        "Random Forest",
        "K-Means",
        "SFT",
        "PPO",
        "DPO",
        "GRPO",
        "LLM fine-tuning",
        "Collaborative filtering",
        "Market basket analysis"
      ]
    },
    {
      "g": "Data & Databases",
      "k": "D",
      "c": "#0e9f8e",
      "s": [
        "PostgreSQL",
        "SQL Server",
        "MySQL",
        "Oracle DB",
        "Oracle APEX",
        "MongoDB",
        "H2",
        "SQLite",
        "TimescaleDB",
        "Redis",
        "Snowflake",
        "Schema design",
        "Indexing",
        "Query plans",
        "Query optimization",
        "Flyway migrations",
        "ETL",
        "Data validation and cross-checks"
      ]
    },
    {
      "g": "Cloud & DevOps",
      "k": "C",
      "c": "#d9a400",
      "s": [
        "AWS",
        "GCP",
        "Cloudflare (R2)",
        "Vercel",
        "Docker (multi-stage builds)",
        "Docker Compose",
        "GitHub Actions CI/CD",
        "Jenkins",
        "Maven",
        "CMake",
        "Linux",
        "Git",
        "GitHub"
      ]
    },
    {
      "g": "Testing & Security",
      "k": "T",
      "c": "#2f9e44",
      "s": [
        "Unit and integration tests",
        "xUnit",
        "Testcontainers",
        "cppcheck",
        "SpotBugs",
        "ESLint",
        "Trivy",
        "OWASP Dependency-Check",
        "TruffleHog",
        "Role-based access control",
        "Audit logging"
      ]
    },
    {
      "g": "Systems & IoT",
      "k": "S",
      "c": "#2f7fd8",
      "s": [
        "C++/CUDA/OpenCL",
        "x86 and ARM GPU optimization",
        "NodeMCU",
        "MQ-135 and DHT11 sensors",
        "MQTT",
        "TCP framing",
        "SECS/GEM",
        "Wireshark"
      ]
    },
    {
      "g": "Reliability & Tools",
      "k": "R",
      "c": "#5f6480",
      "s": [
        "Health endpoints",
        "Request-id logs",
        "Logging",
        "Alerting",
        "Monitoring",
        "Troubleshooting",
        "Runbooks",
        "Documentation",
        "Agile",
        "Claude Code",
        "Cursor",
        "GitHub Copilot"
      ]
    }
  ],
  "projects": [
    {
      "id": "ledgerbull",
      "t": "LedgerBull",
      "st": "prog",
      "cat": "sys",
      "c1": "#1b2a6b",
      "c2": "#3f63ff",
      "line": "Real-time trading and risk platform",
      "via": "C++17 · Java 21",
      "sub": "C++17 matching engine with Java services around it",
      "text": "A personal trading and risk platform that works like a small exchange and brokerage back end. A live crypto price feed comes in, orders are placed and matched by a C++ matching engine, fills are saved, and a position service tracks positions and profit and loss. It uses real market data and a real matching engine, but places no real trades. Phases 0 to 5 are complete, including the post-trade risk monitor and loss-limit kill switch, and the platform is still in progress.",
      "metric": "Phases 0 to 5 done, incl. risk monitor + loss-limit kill switch",
      "tags": [
        "C++17",
        "Java 21",
        "Spring Boot",
        "Spring Cloud",
        "gRPC",
        "PostgreSQL 16",
        "TimescaleDB",
        "Redis",
        "Flyway",
        "Docker",
        "GitHub Actions"
      ],
      "link": "https://github.com/dylan1011/LedgerBull",
      "game": "orderbook",
      "ctx": "A personal trading and risk platform that works like a small exchange and brokerage back end. A live crypto price feed comes in, orders are placed and matched by a C++ matching engine, fills are saved, and a position service tracks positions and profit and loss. It uses real market data and a real matching engine, but places no real trades. Phases 0 to 5 are complete, including the post-trade risk monitor and loss-limit kill switch, and the platform is still in progress.",
      "pts": [
        "Designed a microservices architecture where each service owns its own database: Market Data, Matching Engine, Execution and Position services, behind Spring Cloud Eureka (service discovery), Config Server (central configuration) and API Gateway (routing).",
        "Built the Matching Engine in C++17 with CMake: a price-time priority order book with ordered maps per side, FIFO queues per price level and an index for constant-time cancels, supporting limit and market orders, partial fills, multi-level sweeps and maker-price execution.",
        "Used event sourcing in the engine with an append-only write-ahead log replayed on startup, so the engine rebuilds its exact state after a crash while keeping databases off the matching hot path.",
        "Connected Java and C++ over gRPC with one Protocol Buffers contract generating both sides so they cannot drift.",
        "Built the Market Data service in Java 21 / Spring Boot to ingest a live crypto price feed, store price history in TimescaleDB and keep a Redis latest-price cache.",
        "Built the Execution service in Java 21 / Spring Boot to accept orders, save them before matching, send them to the engine and save fills in PostgreSQL 16.",
        "Built the Position service on its own PostgreSQL 16 database to compute net position with FIFO lots, realized PnL and unrealized PnL.",
        "Stored all prices and money as integer ticks, not floating-point numbers, so every price and PnL value is exact.",
        "Built a post-trade risk monitor and a loss-limit kill switch that stops trading when losses pass a set limit.",
        "Managed every database schema with versioned Flyway migrations, and ran the full system locally with Docker Compose.",
        "Fixed a load-only order sequencing bug by building a fixed-rate load script, logging both sides with order ids and diffing the logs, then made the engine the single source of sequence numbers instead of adding a lock, keeping the script as a regression test.",
        "Verified correctness with order book unit tests, invariants under load (balanced fills, no over-fills, no crossed book) and per-phase verification scripts that assert exact PnL values.",
        "Built GitHub Actions CI with parallel C++ and Java jobs, caching, static analysis (cppcheck, SpotBugs, ESLint) and security scanning (Trivy, OWASP Dependency-Check, TruffleHog) on every change, shipping multi-stage Docker images built with Maven and CMake."
      ]
    },
    {
      "id": "orangebot",
      "t": "OrangeBot",
      "st": "arch",
      "cat": "ai",
      "c1": "#6b2408",
      "c2": "#ff7a1a",
      "line": "Multi-agent RAG chatbot",
      "via": "LangGraph · MCP",
      "sub": "Answers from the wiki, bus times and the calendar",
      "text": "A solo-built multi-agent AI assistant for Syracuse University students. It answers questions about the campus wiki, bus times and the academic calendar by routing each question to the right specialist agent, which looks up real data before answering. It was live for a period and was presented in the CIS 600 Agentic AI course.",
      "metric": "7 agents · 500+ tests · 28% fewer errors",
      "tags": [
        "Python",
        "LangGraph",
        "LangChain",
        "FastAPI",
        "React",
        "MCP",
        "ChromaDB",
        "Mem0",
        "SQLite",
        "GPT-4o-mini"
      ],
      "game": "agents",
      "ctx": "A solo-built multi-agent AI assistant for Syracuse University students. It answers questions about the campus wiki, bus times and the academic calendar by routing each question to the right specialist agent, which looks up real data before answering. It was live for a period and was presented in the CIS 600 Agentic AI course.",
      "pts": [
        "Designed a seven-agent system in LangGraph: a planner agent reads each question, five specialized agents handle the domains, and a final router agent composes the answer.",
        "Built the specialized agents as ReAct agents that reason, call a tool, read the result, and decide the next step.",
        "Exposed tools and data to the agents through MCP (Model Context Protocol), keeping tools separate from agent logic, with ChromaDB retrieval behind MCP so the store stays swappable.",
        "Built retrieval-augmented generation (RAG) over the ChromaDB vector store, so answers come from real documents.",
        "Used GPT-4o-mini and text-embedding-3-small after measuring that a larger model did not justify the added latency.",
        "Built short-term conversation memory with a LangGraph checkpointer on SQLite and long-term memory across sessions with Mem0, all stored locally on disk so the system runs from a clone without cloud credentials.",
        "Built a Python FastAPI backend and a React front end for the chat interface, with API keys injected from environment variables at runtime and pinned dependency versions.",
        "Built a fixed evaluation set of questions with known answers before adding features, measured every change against it, and tuned chunk size and overlap against it.",
        "Wrote 500+ automated tests across routing, tool calls, the API layer and retrieval, reducing errors by 28%.",
        "Traced confidently wrong answers to the planner splitting questions incorrectly by logging every agent’s input and output with a per-request trace id, so a wrong answer can be traced back to the exact step that caused it.",
        "Added end-of-pipeline grounding checks against the question and retrieved context, so the agents answer from retrieved data and do not make up answers."
      ]
    },
    {
      "id": "datasync",
      "t": "DataSync",
      "st": "ship",
      "cat": "sys",
      "c1": "#2d175a",
      "c2": "#7a4ee0",
      "line": ".NET 10 service that keeps two systems in sync",
      "via": ".NET 10 · Postgres",
      "sub": "Catches duplicates, empty runs and drift between two systems",
      "text": "A C# and .NET backend service that loads data from more than one source into PostgreSQL and checks that the sources agree. It focuses on data integrity: loads can be re-run safely and mismatches are caught.",
      "metric": "159 tests",
      "tags": [
        "C#",
        ".NET",
        "EF Core",
        "PostgreSQL",
        "xUnit",
        "Testcontainers",
        "Docker"
      ],
      "link": "https://github.com/dylan1011/DataSync",
      "ctx": "A C# and .NET backend service that loads data from more than one source into PostgreSQL and checks that the sources agree. It focuses on data integrity: loads can be re-run safely and mismatches are caught.",
      "pts": [
        "Built the service in C# and .NET with Entity Framework Core for data access on PostgreSQL.",
        "Implemented idempotent upserts, so running the same load twice never creates duplicate records.",
        "Built a cross-source compare job that checks data across sources and reports records that do not match.",
        "Wrote xUnit integration tests that run against a real PostgreSQL database in Testcontainers with Docker, including the compare checks, instead of relying only on mocks."
      ]
    },
    {
      "id": "jobpilot",
      "t": "H1B JobPilot",
      "st": "prog",
      "cat": "ai",
      "c1": "#0d3b38",
      "c2": "#2bb3a3",
      "line": "Find sponsors, tailor the resume",
      "via": "Python · FastAPI",
      "sub": "USCIS + DOL data, career pages, resume tailoring",
      "text": "A full-stack platform that helps international job seekers find H-1B sponsoring companies with open roles that match their skills, and tailor their applications to each job.",
      "tags": [
        "Python",
        "LangChain",
        "FastAPI",
        "React",
        "Docker",
        "AWS",
        "Cloudflare R2"
      ],
      "note": "Still building. Repo goes public with v1.",
      "ctx": "A full-stack platform that helps international job seekers find H-1B sponsoring companies with open roles that match their skills, and tailor their applications to each job.",
      "pts": [
        "Ingests USCIS and DOL H-1B data into a single store, so users can see which companies actually sponsor instead of searching many separate sources.",
        "Scrapes company career pages as a background job to collect open roles and link them to sponsoring companies.",
        "Uses LangChain for resume tailoring against each job description, served through a FastAPI backend with a React front end and containerized with Docker.",
        "Data ingestion and career page scraping work today, while resume tailoring is still being built.",
        "Moved storage from AWS to Cloudflare R2 to cut cloud cost, and turned off the AWS services the platform used."
      ]
    },
    {
      "id": "fabsentry",
      "t": "FabSentry",
      "st": "ship",
      "cat": "sys",
      "c1": "#262b36",
      "c2": "#66738f",
      "line": "Semiconductor equipment simulator",
      "via": "Java · SECS/GEM",
      "sub": "SECS/GEM, OEE metrics, anomaly detection",
      "text": "A Java desktop application that simulates semiconductor fab equipment (tools) and the host software that watches them. The tools talk to the host using SECS/GEM, the standard communication protocol in semiconductor manufacturing, so the full flow can be tested without real fab equipment. It shows how equipment states, alarms and production metrics are tracked in a fab.",
      "tags": [
        "Java",
        "SECS/GEM",
        "TCP",
        "Swing",
        "JFreeChart",
        "H2"
      ],
      "link": "https://github.com/dylan1011/FabSentry",
      "ctx": "A Java desktop application that simulates semiconductor fab equipment (tools) and the host software that watches them. The tools talk to the host using SECS/GEM, the standard communication protocol in semiconductor manufacturing, so the full flow can be tested without real fab equipment. It shows how equipment states, alarms and production metrics are tracked in a fab.",
      "pts": [
        "Designed an object-oriented Java simulator where each tool runs its own state machine (idle, setup, processing, down) that cycles automatically and also accepts manual host commands, with invalid commands rejected and shown to the operator.",
        "Used SECS/GEM messaging over TCP between the simulated equipment and the host, with SECS-II style messages (such as S1F1 are-you-there requests), as in a real fab.",
        "Simulated four equipment types (Etcher, CVD, CMP and Litho) running at the same time on separate ports, with a console dropdown to connect to any running tool and a separate session, state and event log per tool.",
        "Calculated OEE (Overall Equipment Effectiveness: availability, performance and quality) for each tool, plus per-stage timing analysis and a JFreeChart cycle time trend chart.",
        "Added alarms raised automatically or by the operator, shown in a banner with a Clear Alarm action, and z-score anomaly detection that flags unusual cycle times.",
        "Stored every event, state change and alarm in an H2 audit database, so the full history of each tool is recorded and can be queried later.",
        "Built a Swing dashboard with live JFreeChart charts, a state diagram, per-tool wafer views with different die patterns and colors, and light and dark themes.",
        "Fixed intermittent message failures over TCP by logging raw bytes on the wire and implementing length-prefixed message framing with buffering until a full message arrives.",
        "Published on GitHub with a README that describes it honestly as a simulator and monitor, not a production tool."
      ]
    },
    {
      "id": "alignment",
      "t": "LLM Alignment Lab",
      "st": "ship",
      "cat": "ai",
      "c1": "#4f1229",
      "c2": "#d23d73",
      "line": "SFT, PPO, DPO, GRPO side by side",
      "via": "PyTorch · HF",
      "sub": "Built for the Agentic AI Exhibit, Syracuse University",
      "text": "A research project built as CIS 600 Assignment IV and for the Agentic AI Exhibit at Syracuse University. It shows how a small language model changes when it is trained with different alignment methods, and compares those methods side by side in a way a general audience can follow.",
      "tags": [
        "Python",
        "PyTorch",
        "Hugging Face",
        "SmolLM2-135M"
      ],
      "game": "methods",
      "ctx": "A research project built as CIS 600 Assignment IV and for the Agentic AI Exhibit at Syracuse University. It shows how a small language model changes when it is trained with different alignment methods, and compares those methods side by side in a way a general audience can follow.",
      "pts": [
        "Used SmolLM2-135M, a 135 million parameter open model from Hugging Face, as the base model for every method, chosen on purpose so all four full runs fit limited compute.",
        "Started with supervised fine-tuning (SFT) on input-output pairs to build a working base policy, since the preference and RL methods need a model that already does the task.",
        "Trained PPO with a separate reward model and a clipped objective, DPO (direct preference optimization) directly on preference pairs with a single loss and no reward model, and GRPO (group relative policy optimization) with group-relative scoring.",
        "Built the training code in Python with PyTorch and Hugging Face libraries, and kept training stable across every method.",
        "Compared the outputs and results of the four methods to show how each one changes the model’s behavior.",
        "Built the data visualizations comparing the methods and presented them at the Agentic AI Exhibit at Syracuse University."
      ]
    },
    {
      "id": "leafscan",
      "t": "LeafScan",
      "st": "ship",
      "cat": "ai",
      "c1": "#173d16",
      "c2": "#4fa83f",
      "line": "Plant disease detection",
      "via": "TensorFlow · CNN",
      "sub": "CNN with a Flask UI",
      "text": "A computer vision project that classifies leaf images with a deep learning model and makes the model usable through a simple web app. It covers the full path from training data to a working prediction interface.",
      "metric": "CNN: 96.5% accuracy, ~54K images, 38 classes",
      "tags": [
        "Python",
        "TensorFlow",
        "OpenCV",
        "Flask",
        "CNN"
      ],
      "ctx": "A computer vision project that classifies leaf images with a deep learning model and makes the model usable through a simple web app. It covers the full path from training data to a working prediction interface.",
      "pts": [
        "Trained a convolutional neural network (CNN) in TensorFlow on about 54K labeled images of healthy and diseased leaves across 38 classes, reaching 96.5% accuracy on a held-out test set.",
        "Built the OpenCV image pipeline for resizing, normalization and augmentation, and used augmentation to balance classes that had far fewer samples.",
        "Checked per-class precision and recall instead of trusting the overall accuracy, and watched the gap between training and validation accuracy to catch memorization.",
        "Served the trained model through a Flask web app where a user uploads a leaf photo and gets a diagnosis from the browser."
      ]
    },
    {
      "id": "aerosense",
      "t": "AeroSense",
      "st": "arch",
      "cat": "data",
      "c1": "#0c3550",
      "c2": "#2a8fc4",
      "line": "IoT air quality monitor",
      "via": "Python · MQTT",
      "sub": "NodeMCU + MQ-135 + DHT11 over MQTT",
      "text": "A college IoT project (2022) that measures air quality with low-cost sensors and uses machine learning to classify the readings into air quality levels. It covers the full path from hardware to data to model. The device has since been dismantled and the cloud side turned off.",
      "metric": "Random Forest: 94% accuracy over six levels",
      "tags": [
        "C++",
        "NodeMCU",
        "MQTT",
        "Python",
        "scikit-learn",
        "pandas",
        "Matplotlib",
        "AWS"
      ],
      "ctx": "A college IoT project (2022) that measures air quality with low-cost sensors and uses machine learning to classify the readings into air quality levels. It covers the full path from hardware to data to model. The device has since been dismantled and the cloud side turned off.",
      "pts": [
        "Built a hardware device on a NodeMCU (ESP8266) board with an MQ-135 gas sensor for air quality and a DHT11 sensor for temperature and humidity.",
        "Programmed the device in C++ to read and process the sensor signals close to the hardware and publish readings over MQTT.",
        "Wrote a Python MQTT subscriber that received and stored the readings, hosted on AWS during the project.",
        "Debugged the network traffic between the device and backend with Wireshark.",
        "Cleaned and analyzed the sensor data with pandas, and visualized trends and results with Matplotlib.",
        "Classified air quality into six levels with a Random Forest in scikit-learn at 94% accuracy, choosing it for small tabular data, low overfitting risk and feature importance showing which readings drive the prediction.",
        "Used K-Means clustering as an independent check that the readings naturally group into the six air quality levels the labels claim.",
        "Found preprocessing leakage when the first accuracy looked too high, refit scaling on training data only, and used a confusion matrix to confirm most errors were between neighboring air quality levels.",
        "Automated pipeline runs, log rotation and error summaries with Bash and Python."
      ]
    },
    {
      "id": "shopgraph",
      "t": "ShopGraph",
      "st": "ship",
      "cat": "data",
      "c1": "#4d3a0c",
      "c2": "#c99a24",
      "line": "Product recommendations",
      "via": "Python · Flask",
      "sub": "Collaborative filtering + market basket analysis",
      "text": "A product recommendation system that suggests products to shoppers. It combines two classic recommendation methods and shows the results in a web app.",
      "tags": [
        "Python",
        "Flask",
        "React",
        "pandas"
      ],
      "ctx": "A product recommendation system that suggests products to shoppers. It combines two classic recommendation methods and shows the results in a web app.",
      "pts": [
        "Built collaborative filtering that recommends products based on what similar customers bought or liked.",
        "Built market basket analysis that finds products often bought together, to suggest related items and to work for new users with no history.",
        "Built a Python Flask API that serves the recommendations and a React front end that shows them, keeping ranking and data processing on the server, and defined the API contract first so the front end and backend could be built in parallel.",
        "Prepared and analyzed the purchase data with pandas, and replaced row loops with vectorized pandas operations.",
        "Validated collaborative filtering by holding out known purchases and checking they came back, and filtered association rules by lift with a support floor to remove the popularity effect of common items.",
        "Pinned exact library versions after a pandas version change silently changed a groupby result."
      ]
    }
  ],
  "jobs": [
    {
      "org": "iConsult Collaborative",
      "role": "Software Engineer",
      "where": "Syracuse, NY",
      "from": "Jan 2026",
      "to": "Jul 2026",
      "ctx": "A student-run technology consulting organization at Syracuse University where students build real software for real clients. Worked as a software engineer on client projects in an Agile team, and stayed after graduating in May 2026 to finish the client project through July 2026.",
      "pts": [
        "Owned client features end to end, from requirements with non-technical clients through design, testing, release and support.",
        "Built production features with TypeScript, React and Next.js on Supabase for live client products.",
        "Built backend services and REST APIs in Python and FastAPI, and integrated them with React and Next.js front ends over JSON.",
        "Built LLM-powered AI agents for client products, including LangGraph multi-agent systems for document retrieval and query routing, from requirements through production release.",
        "Built and updated client websites with custom WordPress themes and plugins, using PHP, HTML, CSS, JavaScript and MySQL.",
        "Deployed client platforms on GCP with Docker, and monitored and troubleshot them in production.",
        "Replaced an outdated manual setup document with Docker and Docker Compose environments plus Python and shell setup and teardown scripts, cutting developer setup from almost a full day to a few commands.",
        "Removed hidden setup assumptions by rerunning setup on a wiped machine until it needed zero manual steps, seeded a fixed dataset for reproducible bugs, and ran setup in CI so a broken image failed the pipeline.",
        "Built and maintained CI/CD pipelines in GitHub Actions (checkout, cached install, lint, build, unit tests, image build) on every change, producing images tagged with the commit SHA, with pinned base images and in-container builds for reproducible artifacts, and took part in code reviews.",
        "Automated builds, deployments, environment configuration and log processing with Python and shell on Linux, including a Python log parser that surfaced error patterns instead of manual grepping.",
        "Fixed an intermittent deployment failure by comparing passing and failing runs, pinning an unpinned dependency, and adding an early build check with a clear error message.",
        "Kept services reliable with health endpoints, JSON logs with request ids carried across services, and alerts on failures and error rate, sustaining 99.8% measured service availability.",
        "Diagnosed Linux service issues, including a disk filled by unrotated logs and stale Docker images and memory growth from a connection pool leak on an error path, then fixed the root causes and added disk and memory monitoring.",
        "Wrote runbooks, developer documentation and onboarding notes so teammates could deploy and support each application, and coached teammates on container logs, port mappings and volume mounts so they could debug on their own.",
        "Explained features, progress and technical trade-offs to non-technical clients in plain language.",
        "Used Claude Code, Cursor and GitHub Copilot daily, and reviewed and tested every AI-generated change before it shipped."
      ]
    },
    {
      "org": "Vervali Systems",
      "role": "Software Engineer",
      "where": "Mumbai, India",
      "from": "Jan 2024",
      "to": "Jul 2024",
      "ctx": "A Mumbai-based company that started in software QA and testing and expanded into software development. Worked on client software, including a healthcare platform built on C# and .NET with SQL Server (with some Oracle and PHP in older parts), an eCommerce data migration, and client web platforms.",
      "pts": [
        "Owned a healthcare ERP module for claims and patient records end to end, from design and database work through deployment and client support.",
        "Built the backend in C# and .NET on SQL Server, with Oracle and PHP in older parts, covering data access, schema design and query optimization.",
        "Built a Python pipeline to clean and load legacy client records dating back to about 2010, received as photographs and handwritten files with incomplete and duplicate entries, where accuracy directly affected patient medical history.",
        "Designed validation and cross-checks for claims data at the system boundary, so records that do not match fail loudly instead of reaching a patient’s history or financial reports months later.",
        "Reduced defects reaching the client by about 22%, measured in the defect tracker before and after the validation and pipeline work.",
        "Built role-based access control on data paths and audit logging of record access, with credentials kept out of source, so each user sees only the data their role allows and every change is traceable.",
        "Reduced latency on slow endpoints by about 35% by finding N+1 patterns in the SQL Server query log (over a hundred queries per request), replacing per-row queries with set-based SQL, and indexing filtered columns.",
        "Built a Python ETL pipeline to migrate an eCommerce store’s data from Shopify to Akinon across different data schemas.",
        "Built production web features in Next.js, and client websites with custom WordPress themes and plugins on MySQL.",
        "Deployed client platforms on AWS, and monitored and troubleshot them in production.",
        "Set up a Jenkins pipeline to restore, build, test and package a deployable artifact for each release, making releases repeatable and controlled while reusing the existing QA infrastructure.",
        "Traced a broken client feature to an environment mismatch, rolled back first, then made configuration explicit and validated at startup and moved all shared-environment changes into reviewed configuration in the repo."
      ]
    }
  ],
  "education": [
    {
      "t": "M.S. Computer Science",
      "s": "M.S. CS",
      "k": "Degree",
      "org": "Syracuse University",
      "when": "Aug 2024 – May 2026",
      "st": "done",
      "c1": "#ff7a2f",
      "c2": "#2b3a67",
      "cw": [
        "Agentic AI Systems (CIS 600: agent evaluation, RL for LLMs, securing AI agents)",
        "Machine Learning",
        "Data Mining",
        "Database Systems",
        "Distributed Systems",
        "Design and Analysis of Algorithms"
      ]
    },
    {
      "t": "B.E. Information Technology",
      "s": "B.E. IT",
      "k": "Degree",
      "org": "University of Mumbai",
      "when": "Aug 2019 – May 2023",
      "st": "done",
      "c1": "#2fa8ff",
      "c2": "#1f2f6b",
      "cw": [
        "Artificial Intelligence",
        "Big Data Analytics",
        "Data Structures and Algorithms",
        "Object Oriented Programming",
        "Database Management Systems",
        "Cloud Computing",
        "Web Technologies"
      ]
    },
    {
      "t": "SnowPro Core (COF-C03)",
      "s": "SnowPro Core",
      "k": "Certification",
      "org": "Snowflake",
      "when": "Earned",
      "st": "done",
      "c1": "#38c6ff",
      "c2": "#1a6fb0"
    },
    {
      "t": "AWS Certified AI Practitioner (AIF-C01)",
      "s": "AWS AI Practitioner",
      "k": "Certification",
      "org": "AWS",
      "when": "Earned",
      "st": "done",
      "c1": "#ffb000",
      "c2": "#8a4b00"
    },
    {
      "t": "AWS Developer Associate",
      "s": "AWS Developer Associate",
      "k": "Certification",
      "org": "AWS",
      "when": "(In Progress)",
      "st": "prog",
      "c1": "#9aa3b5",
      "c2": "#4a5266"
    },
    {
      "t": "Cisco Python Essentials 1 & 2",
      "s": "Cisco Python 1 & 2",
      "k": "Certification",
      "org": "Cisco Networking Academy",
      "when": "Earned",
      "st": "done",
      "c1": "#2fc58f",
      "c2": "#155e4a"
    },
    {
      "t": "Cisco Data Science Essentials with Python",
      "s": "Cisco Data Science",
      "k": "Certification",
      "org": "Cisco Networking Academy",
      "when": "Earned",
      "st": "done",
      "c1": "#8b6cff",
      "c2": "#3b2a8a"
    }
  ],
  "about": [
    {
      "ic": "👋",
      "k": "Hello",
      "h": "Hi, I'm Dylan",
      "p": [
        "I am a Software Engineer and M.S. Computer Science graduate from Syracuse University (May 2026), with a B.E. in Information Technology from the University of Mumbai.",
        "I have over one year of professional experience across full-stack development, backend services, data pipelines, DevOps, AI agents and machine learning."
      ],
      "f": [
        [
          "Based in",
          "United States, open to relocate"
        ],
        [
          "Degree",
          "M.S. Computer Science, 2026"
        ]
      ]
    },
    {
      "ic": "🏥",
      "k": "Vervali",
      "h": "Vervali Systems",
      "p": [
        "Built and maintained healthcare software for claims and patient records in C# and .NET on SQL Server.",
        "Added role-based access control, audit logging, and validation and cross-checks that cut defects reaching the client by about 22%."
      ]
    },
    {
      "ic": "🧑‍💻",
      "k": "iConsult",
      "h": "iConsult Collaborative",
      "p": [
        "Built production web apps with TypeScript, React, Next.js and Supabase, Python and FastAPI REST APIs, and LLM-powered AI agents.",
        "Set up Docker environments and CI/CD pipelines, and kept services at 99.8% measured availability."
      ]
    },
    {
      "ic": "🛠️",
      "k": "What I build",
      "h": "What I build",
      "p": [
        "A real-time trading and risk platform with a C++17 matching engine and Java 21 / Spring Boot microservices over gRPC.",
        "A LangGraph multi-agent RAG system with MCP and agent memory, with 500+ tests (28% fewer errors).",
        "A C# / .NET data ingestion and compare service, a Java SECS/GEM equipment simulator, an alignment lab (SFT, PPO, DPO, GRPO), and ML models at 96.5% and 94% accuracy."
      ]
    },
    {
      "ic": "🎯",
      "k": "How I work",
      "h": "How I work",
      "p": [
        "Correct data, reproducible environments, versioned schemas, useful logs, and tests that fail for the right reasons.",
        "Ownership from requirements, design and data modeling through testing, deployment and production support. I deploy on AWS and GCP with Docker and CI/CD."
      ]
    },
    {
      "ic": "🧰",
      "k": "Tools",
      "h": "My daily tools",
      "p": [
        "Claude Code, Cursor and GitHub Copilot every day.",
        "I review and test every change before it ships."
      ]
    },
    {
      "ic": "🚀",
      "k": "Open to",
      "h": "What I'm looking for",
      "p": [
        "Full-time SWE, AI/ML and DevOps roles in the US. Open to relocate."
      ],
      "cta": true
    }
  ],
  "resume": {
    "name": "Dylan_Clement_Butelho_Master_Resume.pdf",
    "pdf": "/resume/Dylan_Clement_Butelho_Master_Resume.pdf",
    "pages": [
      "/resume/page-1.png",
      "/resume/page-2.png",
      "/resume/page-3.png",
      "/resume/page-4.png",
      "/resume/page-5.png",
      "/resume/page-6.png"
    ]
  }
};

/* Globals used by the island engine (app.js). Do not rename. */
var EMAIL = CONTENT.person.email;
var LINKEDIN = CONTENT.person.linkedin;
var LOCATION = CONTENT.person.location;
var SUMMARY = CONTENT.summary;
var COMPETENCIES = CONTENT.competencies;
var DOMAINS = CONTENT.domains;
var SK = CONTENT.skills;
var PJ = CONTENT.projects;
var JOBS = CONTENT.jobs;
var EDU = CONTENT.education;
var ABOUT = CONTENT.about;
/* Master resume PDF + page images for the computer's Resume.pdf viewer (files in public/resume/). */
var RESUME_FILES = CONTENT.resume;
