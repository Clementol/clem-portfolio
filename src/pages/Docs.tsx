import {
  useState,
  useRef,
  useEffect,
  type ReactNode,
  type CSSProperties,
} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { designs } from "../data/designs";

type NFR = {
  k: string;
  v: string;
};

type FullContentEntry = {
  overview: string;
  functional: string[];
  nfr: NFR[];
  note: () => ReactNode; // returns JSX
};

const tableCellStyles = {
  padding: "10px 12px",
  border: "1px solid #e5e7eb",
};
const headingStyles = {
  fontSize: 20,
  fontWeight: 650,
  marginTop: 32,
  marginBottom: 12,
};

const tableStyle: CSSProperties = {
  width: "100%",
  borderCollapse: "collapse",
  fontSize: 14,
  margin: "16px 0",
};
export type FullContent = Record<string, FullContentEntry>;

const fullContent: FullContent = {
  "payment-gateway": {
    overview:
      "Our payment gateway is a high‑performance, PCI‑DSS compliant orchestration platform that allows millions of merchants to accept card payments securely. It abstracts the complexity of tokenisation, processor routing, and reconciliation behind a simple API, turning raw card data into a non‑sensitive token before forwarding transactions to Visa, Mastercard, and other networks. Built to sustain over 10,000 TPS with sub‑200ms authorisation latency and 99.99% availability, it enforces idempotency to prevent duplicate charges, uses ACID‑sharded PostgreSQL for strong consistency, Redis for ephemeral checkout sessions, and Kafka‑driven webhooks for asynchronous status delivery, all while isolating cardholder data inside a minimal HSM‑protected enclave to drastically reduce PCI compliance scope.",
    functional: [
      "Initiate payments & checkout sessions – Merchants create a payment intent and get a temporary, expiring checkout session for the customer.",
      "Secure card tokenization – Raw card data is immediately swapped for a non‑sensitive token inside a PCI‑DSS compliant enclave; no card numbers touch the application databases.",
      "Multi‑processor payment routing & status tracking – Route a tokenized payment to the correct external processor (Visa, Mastercard, etc.) and track the transaction through pending → authorized → captured → failed/refunded.",
      "Refunds & partial payments – Support full or partial refunds and partial captures, with refund idempotency to prevent double‑refunds.",
      "Asynchronous merchant notifications – Deliver payment status updates to merchant webhooks, with automatic retries and a polling fallback.",
    ],
    nfr: [
      {
        k: "Throughput & latency",
        v: "Sustain 10,000+ TPS with a payment authorization p95 latency < 200ms.",
      },
      {
        k: "Availability",
        v: "99.99% uptime (≤ 52 minutes downtime per year), with automatic database failover and circuit breakers on processors.",
      },
      {
        k: "Strong consistency & idempotency",
        v: "ACID transactions on payment aggregates, with unique idempotency keys and database‑level constraints to prevent duplicate charges.",
      },
      {
        k: "Security & PCI‑DSS scope",
        v: "End‑to‑end encryption, PCI‑DSS Level 1 only inside the tokenization/HSM zone; the rest of the system is outside scope.",
      },
      {
        k: "Daily automated reconciliation",
        v: "Match internal transaction records against processor settlement files daily, with alerting on discrepancies.",
      },
    ],
    note: () => {
      return (
        <>
          <p>
            Our payment gateway is a high‑performance, PCI‑DSS compliant
            orchestration platform that allows millions of merchants to accept
            card payments securely. It abstracts the complexity of tokenisation,
            processor routing, and reconciliation behind a simple API, turning
            raw card data into a non‑sensitive token before forwarding
            transactions to Visa, Mastercard, and other networks. Built to
            sustain over 10,000 TPS with sub‑200ms authorisation latency and
            99.99% availability, it enforces idempotency to prevent duplicate
            charges, uses ACID‑sharded PostgreSQL for strong consistency, Redis
            for ephemeral checkout sessions, and Kafka‑driven webhooks for
            asynchronous status delivery, all while isolating cardholder data
            inside a minimal HSM‑protected enclave to drastically reduce PCI
            compliance scope.
          </p>
          <h1 style={headingStyles}>High‑Level System Context</h1>
          <p>
            We are building a payment orchestration layer that sits between
            millions of merchants and multiple card networks / processors. The
            core flows:
          </p>
          <ol>
            <li>
              <strong>
                Merchant creates a payment intent → gets a checkout session.
              </strong>
            </li>
            <li>
              <strong>Customer enters card details</strong> → tokenization
              returns a non‑sensitive token.
            </li>
            <li>
              <strong>Checkout is confirmed →</strong>token is detokenised
              inside a secure zone, forwarded to the processor.
            </li>
            <li>
              <strong>Asynchronous notification</strong>via webhooks, daily
              reconciliation with processor settlement files.
            </li>
          </ol>
          All writes use <strong>PostgreSQL</strong> (sharded by merchant_id);
          read‑heavy queries hit <strong>read replicas</strong>. Sessions and
          idempotency cache live in <strong>Redis</strong>.
          <h2 style={headingStyles}>Key Design Decisions & Rationale</h2>
          <h4 style={headingStyles}>
            {" "}
            Why Redis for Checkout Sessions (not the database)
          </h4>
          <ul>
            <li>
              Sessions are <strong>temporary</strong> (95% of checkouts &lt; 5
              minutes, hard TTL 30 min).
            </li>
            <li>
              Auto‑expiry via Redis TTL eliminates manual garbage collection.
            </li>
            <li>
              <strong>In‑memory speed</strong>: session validation (step 4) must
              be sub‑millisecond to meet latency budget.
            </li>
            <li>
              At 10,000 TPS peak, session reads/writes would flood a relational
              DB – Redis absorbs this with ease.
            </li>
          </ul>
          <p>
            We never poll the DB for active sessions; the session ID itself
            encodes enough to quickly fetch from Redis.
          </p>
          <h4 style={headingStyles}>
            {" "}
            Why PostgreSQL for Transactions & PaymentIntents (ACID, sharded)
          </h4>
          <ul>
            <li>
              Payments must be strongly consistent (CP in CAP). PostgreSQL
              synchronous replication gives RPO=0.
            </li>
            <li>
              Idempotency is enforced via a UNIQUE constraint on idempotency_key
              – this is a database‑level guarantee, impossible to achieve with
              eventual‑consistent stores.
            </li>
            <li>
              Sharding by merchant_id partitions the heavy load; each shard
              hosts ~10k merchants. All queries within a merchant’s context go
              to one shard, avoiding cross‑shard transactions.
            </li>
            <li>
              Read replicas handle status queries (GET
              /v1/payments/&#123;id&#125;), which are 95% of traffic.
            </li>
          </ul>
          <h4 style={headingStyles}>Tokenization & PCI‑DSS Scope Reduction</h4>
          <ul>
            <li>
              <strong>
                Raw card data never enters our application databases
              </strong>
              .
            </li>
            <li>
              A separate tokenization service, deployed in a minimal
              PCI‑compliant enclave, uses an HSM to encrypt card data and
              returns a one‑way token (tok_xxx).
            </li>
            <li>
              Sharding by merchant_id partitions the heavy load; each shard
              hosts ~10k merchants. All queries within a merchant’s context go
              to one shard, avoiding cross‑shard transactions.
            </li>
            <li>
              Why? PCI‑DSS Level 1 certification for the whole platform would be
              prohibitive. By isolating card handling, we limit the compliance
              scope to a tiny, hardened service. The rest of the system sees
              only tokens.
            </li>
          </ul>
          <h4 style={headingStyles}>
            {" "}
            Idempotency – The Critical Duplicate‑Charge Prevention
          </h4>
          <ul>
            <li>Clients send an Idempotency‑Key (UUID) header.</li>
            <li>
              The backend checks a Redis cache (TTL 24h) → if present, return
              cached response.
            </li>
            <li>
              If not, the UNIQUE constraint on idempotency_key in the database
              acts as a second lock. First writer wins; concurrent requests
              either wait or get the cached result.
            </li>
            <li>
              <strong>Why both?</strong> Redis gives a fast, no‑query rejection
              path for retried requests; the database constraint is the ultimate
              safety net.
            </li>
          </ul>
          <h4 style={headingStyles}>Async Webhooks with Kafka</h4>
          <ul>
            <li>
              Payment state changes are published to a Kafka topic (replication
              factor 3, 7‑day retention).
            </li>
            <li>
              Webhook workers consume events and deliver to merchant endpoints.
            </li>
            <li>
              Retry logic (30s, 5min, 1h) and dead‑letter queue ensure
              at‑least‑once delivery without blocking the payment flow.
            </li>
            <li>
              <strong>Why Kafka?</strong> It decouples the synchronous 200ms
              path from potentially slow/unreliable merchant servers. Merchants
              also have a polling fallback (GET /v1/payments/&#123;id&#125;).
            </li>
          </ul>
          <h4 style={headingStyles}>Processor Routing & Circuit Breaker</h4>
          <ul>
            <li>
              An <strong>Orchestrator</strong> (stateless) selects the
              appropriate processor based on card brand, amount, merchant
              config.
            </li>
            <li>
              <strong>Circuit breaker:</strong> after 5 consecutive failures
              from a processor, the circuit opens and traffic is routed to a
              backup processor. This prevents cascading failures and gives the
              primary time to recover.
            </li>
            <li>
              <strong>Pending verification state</strong>: if a processor call
              times out, the transaction is marked pending_verification –
              reconciliation will later determine the true status, avoiding
              false failures.
            </li>
          </ul>
          <h2 style={headingStyles}> Improvements</h2>
          <p>
            While the original design is solid, I propose the following
            enhancements to reduce complexity and increase reliability.
          </p>
          <h4 style={headingStyles}>
            Simplify Entity Model: Merge PaymentIntent & Transaction
          </h4>
          <p>
            Current: Two separate entities with overlapping status fields and a
            foreign key. Proposal: Introduce a single Payment Aggregate that
            tracks the full lifecycle from requires_payment_method through
            processing to succeeded/failed. Processor‑specific data
            (processor_txn_id, auth_code) are embedded as a sub‑document.
          </p>
          <br />
          <span>
            <strong>Why:</strong>
          </span>
          <ul>
            <li>
              Eliminates joins and potential inconsistencies between intent and
              transaction state.
            </li>
            <li>
              State transitions are enforced in one place, making idempotency
              and reconciliation simpler.
            </li>
            <li>
              The idempotency_key remains on the Payment entity, preventing
              double‑processing at the root.
            </li>
          </ul>
          <h4 style={headingStyles}>
            {" "}
            Replace Daily Polling Reconciliation with Processor Settlement
            Webhooks (where available)
          </h4>
          <p>
            <strong>Current:</strong> Recon service polls the DB and downloads
            processor settlement files daily. Improvement: Where processors
            support it (e.g., Stripe, Adyen), consume real‑time settlement
            notifications via webhooks.
          </p>
          <ul>
            <li>
              Reduces nightly batch load and speeds up discrepancy detection.
            </li>
            <li>
              Fallback to file‑based batch for processors that don’t offer push.
            </li>
          </ul>
          <h4 style={headingStyles}>
            Unified Checkout API to Reduce Integration Friction
          </h4>
          <p>
            <strong>Current flow:</strong>3 steps - create payment intent,
            create checkout session, process checkout. Proposal: Offer a single
            POST /v1/checkout-sessions that accepts amount, currency, return
            URLs, and optionally card token. The service internally orchestrates
            intent & session creation.
          </p>
          <ul>
            <li>Keeps the granular APIs for power users.</li>
            <li>Reduces round trips, simpler for merchant developers.</li>
          </ul>
          <h4 style={headingStyles}>
            Event‑Sourced Audit Log for Payment State Changes
          </h4>
          <p>
            <strong>Addition</strong>: Append every state change to an immutable
            event store (could be a dedicated Kafka topic or an events table).
          </p>
          <p>
            <strong>Why</strong>: Financial audit requirements demand a
            complete, tamper‑proof history. Using the same Kafka topic that
            feeds webhooks (with compaction) we get an event log “for free”. For
            the database, a payment_events table with (payment_id, sequence,
            event_type, data) allows time‑travel queries and easier debugging.
          </p>
          <ul>
            <li>Keeps the granular APIs for power users.</li>
            <li>Reduces round trips, simpler for merchant developers.</li>
          </ul>
          <h4 style={headingStyles}>
            {" "}
            Multi‑Region Active‑Active for Global Latency & Disaster Recovery
          </h4>
          <p>
            <strong>Current</strong>: Primary‑standby PostgreSQL with failover
            in 30s. Improvement: Deploy in at least two regions with
            active‑active API gateways and sharded database topologies that
            replicate asynchronously between regions (RPO &lt;1s).
          </p>
          <p>
            <strong>Why</strong>: Financial audit requirements demand a
            complete, tamper‑proof history. Using the same Kafka topic that
            feeds webhooks (with compaction) we get an event log “for free”. For
            the database, a payment_events table with (payment_id, sequence,
            event_type, data) allows time‑travel queries and easier debugging.
          </p>
          <ul>
            <li>
              Merchants can be pinned to a region based on geography, reducing
              auth latency.
            </li>
            <li>
              In case of full region loss, traffic shifts with minimal data
              loss.
            </li>
            <li>
              Trade‑off: higher complexity, but necessary for 99.99%
              availability with global merchants.
            </li>
          </ul>
          <h4 style={headingStyles}>
            Explicit Idempotency Cache Warm‑up on First Attempt
          </h4>
          <p>
            <strong>Current</strong>: Cache miss → DB insertion → cache write.
          </p>
          <p>
            <strong>Improvement</strong>: Write the “in‑progress” state to Redis
            immediately before touching the database. If a retry arrives while
            the payment is processing, it immediately receives a 202 Accepted
            with a Retry‑After header, reducing database contention and
            duplicate processing attempts.
          </p>
          <ul>
            <li>
              Merchants can be pinned to a region based on geography, reducing
              auth latency.
            </li>
            <li>
              In case of full region loss, traffic shifts with minimal data
              loss.
            </li>
            <li>
              Trade‑off: higher complexity, but necessary for 99.99%
              availability with global merchants.
            </li>
          </ul>
          <h2>Scaling &amp; Operational Readiness</h2>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 14,
              margin: "16px 0",
            }}
          >
            <thead>
              <tr>
                <th style={tableCellStyles}>Concern</th>
                <th style={tableCellStyles}>Solution</th>
                <th style={tableCellStyles}>Rationale</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>10k+ TPS</td>
                <td style={tableCellStyles}>
                  Stateless services behind LB; DB sharded by merchant; Redis
                  for hot data.
                </td>
                <td style={tableCellStyles}>
                  Horizontal scaling without bottlenecks.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>&lt;200ms p95</td>
                <td style={tableCellStyles}>
                  Connection pooling to processors; Redis for sessions;
                  co-located tokenization.
                </td>
                <td style={tableCellStyles}>
                  Minimises network hops; predictable latency.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>No data loss</td>
                <td style={tableCellStyles}>
                  Synchronous replication, WAL archiving, Kafka retention.
                </td>
                <td style={tableCellStyles}>
                  RPO=0 for committed transactions.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>PCI compliance</td>
                <td style={tableCellStyles}>
                  Tokenization enclave; HSM for key management.
                </td>
                <td style={tableCellStyles}>
                  Reduces audit scope drastically.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Duplicate charges</td>
                <td style={tableCellStyles}>
                  UNIQUE constraint + idempotency cache.
                </td>
                <td style={tableCellStyles}>
                  Proven pattern for payment gateways.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Daily reconciliation</td>
                <td style={tableCellStyles}>
                  Automated matching by processor_txn_id + amount.
                </td>
                <td style={tableCellStyles}>
                  Regulatory requirement, protects revenue.
                </td>
              </tr>
            </tbody>
          </table>
          <h2>Summary</h2>
          <p>
            This design simplifies the payment flow to a single orchestrated
            aggregate, uses best‑fit data stores (Redis for ephemeral,
            PostgreSQL for durable) and enforces idempotency at multiple layers.
            The tokenization enclave isolates PCI scope, while Kafka and circuit
            breakers add resilience. The proposed improvements reduce
            integration complexity, tighten data consistency, and prepare us for
            global scale with minimal re‑architecture. We can start with a core
            region deployment and gradually add the multi‑region capability as
            transaction volume grows. The key is that every decision – from
            sharding key to session TTL – is directly tied to our non‑functional
            requirements of scale, latency, and correctness.
          </p>
        </>
      );
    },
  },
  "stock-broker": {
    overview:
      "End‑to‑end design of a retail trading platform that integrates with NGX. It covers user onboarding, real‑time market data, order placement through multiple order types, portfolio tracking, and fund management. The system must handle 100K+ orders/min during peaks, deliver sub‑50ms price updates, and guarantee no order loss, no duplicate trades, and no overdraft.",
    functional: [
      "User registration, login, and KYC verification.",
      "Real‑time stock prices, historical charts (candlestick/line)",
      "Bank account linking for deposits/withdrawals",
      "Watchlist with WebSocket‑based live updates",
      "Portfolio with live P&L and performance metrics",
      "Orders: Market, Limit, Stop‑Loss; state machine PENDING → PLACED → CANCELLED → FAILED → EXECUTED",
    ],
    nfr: [
      {
        k: "Scale",
        v: "Millions of users. Over 300 stocks",
      },
      {
        k: "CAP",
        v: "Availability during trading hours. No overdraft, no duplicate trades – strict financial correctness",
      },
      {
        k: "Latency",
        v: "<100ms order latency. Price update latency < 50ms",
      },
      {
        k: "Data retention",
        v: "Real‑time prices forever (1‑min granularity), aggregated downsampling",
      },
    ],
    note: () => {
      return (
        <>
          <p>
            <strong>Event backbone</strong>: Kafka topics{" "}
            <code>new_orders</code>, <code>verified_orders</code>,{" "}
            <code>order_status</code>, <code>stock_price</code> decouple all
            services.
          </p>
          <h2 style={headingStyles}>Event‑Driven Core (Kafka)</h2>
          <p>
            Why: Order processing is inherently asynchronous and multi‑stage.
            Kafka partitions by user_id or order_id guarantees ordering per
            entity, allows horizontal scaling of consumers, and provides
            at‑least‑once delivery.
          </p>
          <ul>
            <li>
              <strong>Decoupling:</strong> Order Service doesn’t wait for
              validation or exchange execution. User gets immediate 200 OK.
            </li>
            <li>
              <strong>Fault tolerance:</strong> Even if a consumer crashes,
              events remain in Kafka and are re‑processed.
            </li>
            <li>
              <strong>Scaling:</strong> Add more Validator or Exchange Gateway
              instances independently.
            </li>
          </ul>
          <h2 style={headingStyles}>
            Real‑Time Prices: Redis PubSub + WebSocket
          </h2>
          <p>
            Why: We need sub‑50ms fan‑out to millions of connections. Polling is
            impossible at this scale.
          </p>
          <h5 style={headingStyles}>Pipeline:</h5>
          <ul>
            <li>
              <strong>Price Tracker:</strong> Subscribes to exchange feed
              (FIX/WebSocket), writes to InfluxDB for historical data, and
              PUBLISHes to Redis channel stock_price.
            </li>
            <li>
              <strong>WebSocket Gateways:</strong> (Stateless except for
              connection mapping) SUBSCRIBE to the same channel. They filter and
              push only to clients who watch that symbol.
            </li>
            <li>
              <strong>Latency:</strong> Exchange → Price Tracker (~5ms) → Redis
              PUBLISH (~2ms) → fan‑out to gateway (~3ms) → client (~10ms) ≈
              20ms.
            </li>
            <li>
              <strong>Bandwidth saving:</strong> A client watching 10 stocks
              receives only those 10 updates, not all 8000+.
            </li>
          </ul>
          <p>
            <strong>Why Redis PubSub?</strong> In‑memory fan‑out with &lt;10ms
            delivery, proven at scale. No complex topic‑per‑symbol overhead; a
            single channel with server‑side filtering works efficiently.
          </p>
          <h2 style={headingStyles}>Time‑Series Data: InfluxDB</h2>
          <p>
            <strong>Why not a relational DB?</strong> 100K+ writes/sec of tick
            data, combined with range queries for charts (1-day, 1-year
            candles). InfluxDB is purpose‑built:
          </p>
          <ul>
            <li>
              <strong>High write throughput:</strong> Automatic downsampling
              handles data transitions (1‑min → 5‑min → hourly → daily).
            </li>
            <li>
              <strong>Efficient aggregations:</strong> Time‑range queries
              execute efficiently in less than 100ms.
            </li>
            <li>
              <strong>Retention policies:</strong> Fine‑grained data is kept
              forever with aggregates computed by continuous queries.
            </li>
          </ul>
          <h2 style={headingStyles}>Funds Locking & Overdraft Prevention</h2>
          <p>
            Why: Financial correctness is paramount. A user with 50,000 naira
            placing two simultaneous buy orders must never overdraw.
          </p>
          <p>
            Approach: <strong>Pessimistic locking</strong> (SELECT ... FOR
            UPDATE) in a single transaction:
          </p>
          <ol>
            <li>
              <strong>Begin transaction:</strong> Start the database transaction
              block.
            </li>
            <li>
              <strong>Select and lock row:</strong>{" "}
              <code>
                SELECT available_balance FROM funds WHERE user_id=? FOR UPDATE
              </code>{" "}
              locks the row.
            </li>
            <li>
              <strong>Check balance:</strong> If balance insufficient →
              rollback, return “Insufficient funds”.
            </li>
            <li>
              <strong>Update balances:</strong> Deduct from available_balance,
              add to locked_balance.
            </li>
            <li>
              <strong>Commit transaction:</strong> Commit – lock released.
            </li>
          </ol>
          <p>
            This serialises concurrent fund operations for the same user.
            Isolation level: SERIALIZABLE. This slightly reduces throughput but
            eliminates any possibility of overdraft. For portfolio (less
            critical), we use optimistic locking to improve performance.
          </p>
          <h2 style={headingStyles}>Order Idempotency & State Machine</h2>
          <p>
            <strong>Why:</strong> Network retries or double‑clicks must not
            create duplicate orders.
          </p>
          <p>
            Improvement over original: The API requires an idempotency key
            (X-Idempotency-Key header). The Order Service stores the key in
            Redis with TTL 5min. If a request with the same key arrives, it
            returns the already‑created order response, preventing duplicates at
            the API level.
          </p>
          <p>State transitions are strictly managed:</p>
          <ul>
            <li>
              <strong>Order Lifecycles:</strong> <code>PENDING</code> &rarr;
              (funds locked) &rarr; <code>VERIFIED</code> (risk checks passed)
              &rarr; <code>PLACED</code> (sent to exchange) &rarr;{" "}
              <code>EXECUTED</code> / <code>REJECTED</code> /{" "}
              <code>CANCELLED</code>.
            </li>
            <li>
              <strong>State Persistence:</strong> The state is persisted in the
              Orders table and propagated via Kafka to downstream services.
            </li>
          </ul>
          <h2 style={headingStyles}>Portfolio & P&L Calculation</h2>
          <p>
            <strong>Why:</strong> Stock prices change every second; storing
            computed P&L would quickly become stale and dangerous.
          </p>
          <p>
            <strong>Design:</strong> The Portfolio table stores only static
            data: quantity, avg_buy_price, total_investment. Current value and
            P&L are computed on‑the‑fly when the user requests the portfolio
            view:
          </p>
          <ol>
            <li>
              <strong>Fetch holdings:</strong> Fetch the user’s holdings from
              the DB.
            </li>
            <li>
              <strong>Get live prices:</strong> For each holding, get the live
              price from Redis (<code>stock_price:&#123;symbol&#125;</code>).
            </li>
            <li>
              <strong>Calculate metrics:</strong> Calculate{" "}
              <code>current_value = quantity &times; current_price</code>,{" "}
              <code>unrealized P&L = current_value - total_investment</code>.
            </li>
          </ol>
          <p>
            This guarantees the displayed data is always based on the most
            recent price.
          </p>
          <h2 style={headingStyles}>Critical Data Flows (Simplified)</h2>
          <h2>Order Placement (Market Buy)</h2>
          <ol>
            <li>
              <strong>API Call:</strong> <code>/api/v1/orders</code> with
              idempotency key.
            </li>
            <li>
              <strong>Order Service:</strong>
              <ul>
                <li>Validate JWT, stock symbol, market hours.</li>
                <li>
                  Lock funds (pessimistic lock) based on cached price +
                  commission.
                </li>
                <li>
                  Insert order with status <code>PENDING</code>.
                </li>
                <li>
                  Publish to Kafka <code>new_orders</code>.
                </li>
                <li>
                  Return 200 with <code>orderId</code>.
                </li>
              </ul>
            </li>
            <li>
              <strong>Validator Consumer:</strong>
              <ul>
                <li>
                  Deduplicate (Redis <code>SETNX</code> with order ID for 30s).
                </li>
                <li>Risk checks (user exposure, circuit breaker).</li>
                <li>
                  Update status &rarr; <code>VERIFIED</code>, publish to{" "}
                  <code>verified_orders</code>.
                </li>
              </ul>
            </li>
            <li>
              <strong>Exchange Gateway:</strong>
              <ul>
                <li>Convert to FIX protocol, send to NSE/BSE.</li>
                <li>
                  Update status &rarr; <code>PLACED</code>.
                </li>
                <li>Exchange matches order, sends execution report.</li>
                <li>
                  Exchange Gateway &rarr; publish{" "}
                  <code>order_status (EXECUTED)</code>.
                </li>
              </ul>
            </li>
            <li>
              <strong>Order Tracker:</strong> Update order, insert trade, unlock
              funds (actual cost).
            </li>
            <li>
              <strong>Portfolio Service:</strong> Update holdings (quantity,
              avg. buy price).
            </li>
            <li>
              <strong>Notification Service:</strong> Push/email confirmation.
            </li>
          </ol>
          <h2 style={headingStyles}>Real‑time Price Push</h2>
          <ol>
            <li>
              <strong>Price Tracker receives tick:</strong>{" "}
              <code>&#123;symbol: "RELIANCE", price: 2458.75&#125;</code>.
            </li>
            <li>
              <strong>Dual write:</strong>
              <ul>
                <li>
                  <code>INSERT</code> into InfluxDB (time‑series storage).
                </li>
                <li>
                  <code>PUBLISH</code> stock_price to Redis.
                </li>
              </ul>
            </li>
            <li>
              <strong>Broadcast:</strong> All WebSocket Gateways (subscribed to
              stock_price) receive the message.
            </li>
            <li>
              <strong>Gateway filters:</strong> For every connected client, if
              client watches “RELIANCE”, send via WebSocket.
            </li>
            <li>
              <strong>Client update:</strong> Client updates UI in &lt;50ms.
            </li>
          </ol>
          <h2 style={headingStyles}>Scaling & Performance Strategies</h2>
          <ul>
            <li>
              <strong>Database Sharding:</strong> Orders and Portfolio tables
              sharded by <code>user_id</code> (10+ shards). Each user’s data
              stays together.
            </li>
            <li>
              <strong>Read Replicas:</strong> Portfolio GET, watchlist, and
              order history served by read replicas (95% traffic). Master
              handles writes.
            </li>
            <li>
              <strong>WebSocket Auto‑scaling:</strong> Add gateway instances
              when connection count per server exceeds 10K. Sticky sessions
              based on <code>user_id</code> hash maintain WebSocket state.
            </li>
            <li>
              <strong>Exchange Connection Pooling:</strong> 400–500 persistent
              FIX connections reused for order groups, avoiding handshake
              overhead.
            </li>
            <li>
              <strong>Caching:</strong> Current price in Redis (TTL 1 sec).
              Popular historical chart data cached for 5 min.
            </li>
            <li>
              <strong>Rate Limiting:</strong> Per user 10 orders/sec, per
              endpoint 100 req/sec. Global circuit breaker at 100K orders/min to
              protect the exchange.
            </li>
            <li>
              <strong>Async Notifications:</strong> Kafka‑driven, non‑blocking,
              with retry and dead‑letter queue.
            </li>
          </ul>
          <h2 style={headingStyles}>
            Proposed Improvements to the Original Design
          </h2>
          <p>
            The original design is solid, but the following changes will
            significantly strengthen reliability and correctness in production.
          </p>
          <h3 style={headingStyles}>Idempotency Keys for Order API</h3>
          <ul>
            <li>
              <strong>Problem:</strong> Network retries could create duplicate
              orders.
            </li>
            <li>
              <strong>Solution:</strong> Client sends a unique{" "}
              <code>X-Idempotency-Key</code>. The server stores it in Redis with
              the created order ID. Duplicate requests return the same 200
              response without creating a new order. This is the first line of
              defence before Kafka deduplication.
            </li>
          </ul>
          <h3 style={headingStyles}>
            Exactly‑Once Semantics in Kafka (where needed)
          </h3>
          <ul>
            <li>
              <strong>Critical flows (funds unlocking):</strong> Use idempotent
              producers and transactional reads/writes. This prevents a consumer
              crash from re‑processing an execution report and double‑deducting
              funds.
            </li>
            <li>
              <strong>Non‑critical updates (notifications):</strong>{" "}
              At‑least‑once delivery is acceptable.
            </li>
          </ul>
          <h3 style={headingStyles}>Partial Fill Handling</h3>
          <ul>
            <li>
              <strong>Limitation:</strong> The original design assumes immediate
              full execution. In reality, <code>LIMIT</code> orders can be
              partially filled.
            </li>
            <li>
              <strong>Requirements:</strong> The system architecture must
              handle:
              <ul>
                <li>
                  Exchange sends <code>ExecType = 1</code> (Partially Filled)
                  with executed quantity.
                </li>
                <li>
                  Order status remains <code>PLACED</code> until fully filled or
                  cancelled.
                </li>
                <li>Funds/shares are unlocked proportionally.</li>
              </ul>
            </li>
            <li>
              <strong>Required Changes:</strong> Funds table and Portfolio
              locking logic must support partial unlocks. The order status
              should allow a <code>PARTIALLY_FILLED</code> state.
            </li>
          </ul>
          <h3 style={headingStyles}>Partial Fill Handling</h3>
          <ul>
            <li>
              <strong>Limitation:</strong> The original design assumes immediate
              full execution. In reality, <code>LIMIT</code> orders can be
              partially filled.
            </li>
            <li>
              <strong>Requirements:</strong> The system architecture must
              handle:
              <ul>
                <li>
                  Exchange sends <code>ExecType = 1</code> (Partially Filled)
                  with executed quantity.
                </li>
                <li>
                  Order status remains <code>PLACED</code> until fully filled or
                  cancelled.
                </li>
                <li>Funds/shares are unlocked proportionally.</li>
              </ul>
            </li>
            <li>
              <strong>Required Changes:</strong> Funds table and Portfolio
              locking logic must support partial unlocks. The order status
              should allow a <code>PARTIALLY_FILLED</code> state.
            </li>
          </ul>
          <h3 style={headingStyles}>
            Circuit Breaker & Bulkhead at API Gateway
          </h3>
          <ul>
            <li>
              <strong>Circuit Breaker:</strong> Add a circuit breaker per
              downstream service (Order, Portfolio, etc.) at the gateway level
              to fail fast rather than queueing threads if a service is slow or
              failing.
            </li>
            <li>
              <strong>Bulkhead Isolation:</strong> Bulkhead thread pools isolate
              critical paths (trading) from non‑critical paths (watchlist,
              history).
            </li>
          </ul>
          <h3 style={headingStyles}>CQRS for Portfolio Views</h3>
          <ul>
            <li>
              <strong>Bottleneck:</strong> The current design computes portfolio
              P&L on read by fetching live prices, which could slow down users
              with many holdings.
            </li>
            <li>
              <strong>Improvement:</strong> Use an asynchronously updated
              materialized view. A Portfolio Projector updates a sharded{" "}
              <code>portfolio_snapshot</code> table with fresh quantities and
              cost bases upon trade execution. The service still fetches live
              prices on read, but uses pre‑computed aggregations to lower
              per‑request complexity.
            </li>
          </ul>
          <h3 style={headingStyles}>Distributed Tracing & Monitoring</h3>
          <ul>
            <li>
              <strong>Trace context propagation:</strong> Implement trace
              context propagation using Kafka headers. Every order gets a unique{" "}
              <code>traceId</code> flowing from the API &rarr; Kafka &rarr; all
              consumers to simplify distributed debugging.
            </li>
            <li>
              <strong>Key metrics to monitor:</strong> Track order latency
              histograms, end‑to‑end execution time, Kafka consumer lag, and
              funds lock contention.
            </li>
          </ul>
          <h3 style={headingStyles}>Enhanced Anti‑Fraud / Rate Limiting</h3>
          <ul>
            <li>
              <strong>Behavioural rate limiting:</strong> Detect patterns like
              rapid small orders on illiquid stocks using a Redis‑backed sliding
              window per user+stock pair.
            </li>
            <li>
              <strong>KYC integration:</strong> Integrate with the KYC service
              to automatically flag high‑risk transactions.
            </li>
          </ul>
        </>
      );
    },
  },
  "e-commerce": {
    overview:
      "E-Commerce Platform for 10M MAU. A production‑ready design that balances high availability for browsing/search with strong consistency for inventory and payments. The architecture is built around polyglot persistence, event‑driven decoupling, and distributed locking to prevent overselling – all while keeping the system easy to understand, operate, and scale.",
    functional: [
      "Product Search – Users can search and find products by title or name.",
      "Product Details – Users can view full product details (description, images, available quantity, reviews)",
      "Add to Cart – Users can select a quantity and move an item into a shopping cart.",
      "Checkout & Payment – Users can make a payment and complete the checkout process.",
      "Order Status – Users can check the status of their orders.",
      "Limited Stock Management – The system correctly handles the purchase of items that have limited stock (i.e., prevents overselling).",
    ],
    nfr: [
      {
        k: "Scale",
        v: "Support 10 orders/second (normal), scaling up for peak events. 10 million MAU. 100M+ products across multiple categories. 100K+ searches per second during peak (sales events).",
      },
      {
        k: "Low Latency Search",
        v: "Fast product search with filters must respond in < 500ms",
      },
      {
        k: "CAP Trade‑offs",
        v: "Highly available for searching and viewing items. Highly consistent for placing orders, inventory updates, and payment processing.",
      },
      {
        k: "Inventory Consistency:",
        v: "Strong consistency for all inventory changes; absolutely no overselling of limited‑stock items",
      },
      {
        k: "Payment Reliability",
        v: "Exactly‑once payment processing enforced through idempotency (e.g., one charge per order, even on webhook retries)",
      },
    ],
    note: () => {
      return (
        <>
          <h2>Simplified Architecture & Service Landscape</h2>
          <p>
            At the highest level, clients hit an API Gateway that routes
            requests to 7 core services. The data flow is separated into two
            lanes:
          </p>

          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 14,
              margin: "16px 0",
            }}
          >
            <thead>
              <tr>
                <th style={tableCellStyles}>Lane</th>
                <th style={tableCellStyles}>Consistency</th>
                <th style={tableCellStyles}>Data Stores</th>
                <th style={tableCellStyles}>Key Operation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>Catalog & Browse</td>
                <td style={tableCellStyles}>
                  Eventual consistency (acceptable 1-2s lag)
                </td>
                <td style={tableCellStyles}>MongoDB, Elasticsearch, Redis</td>
                <td style={tableCellStyles}>Product search, details, images</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Transactional</td>
                <td style={tableCellStyles}>Strong consistency (ACID)</td>
                <td style={tableCellStyles}>PostgreSQL, MySQL, Redis locks</td>
                <td style={tableCellStyles}>
                  Cart, checkout, inventory, orders, payments
                </td>
              </tr>
            </tbody>
          </table>

          <p>
            All services communicate asynchronously via Kafka for state
            propagation; synchronous calls are used only where immediate
            response is required (e.g., checkout validation).
          </p>

          <h3 style={headingStyles}>
            Services – Responsibilities & Technology Choices
          </h3>

          <h4 style={headingStyles}>1. User Service</h4>
          <p>
            <strong>Data:</strong> MySQL (users, addresses, payment methods)
          </p>
          <p>
            <strong>Why MySQL:</strong> ACID transactions for account updates;
            relational model fits the structured nature of user profiles.
          </p>

          <h4 style={headingStyles}>2. Product Service</h4>
          <p>
            <strong>Data:</strong> MongoDB (product catalog)
          </p>
          <p>
            <strong>Why MongoDB:</strong> Products have highly variant
            attributes (phones have RAM/camera, books have author/ISBN). A
            flexible document schema avoids sparse columns and endless schema
            migrations.
          </p>
          <p>
            <strong>Read-optimised path:</strong> Search and product details are
            served from Elasticsearch and Redis, not directly from MongoDB.
          </p>

          <h4 style={headingStyles}>3. Search Service</h4>
          <p>
            <strong>Data:</strong> Elasticsearch (full-text + faceted search),
            Redis (result cache)
          </p>
          <p>
            <strong>Why Elasticsearch:</strong> Purpose-built for relevance
            scoring, fuzzy matching, synonyms, and aggregations – outperforms
            any relational database for complex product search at scale.
          </p>
          <p>
            <strong>Sync mechanism:</strong> Change Data Capture (CDC) from
            MongoDB → Kafka → Elasticsearch indexer keeps search current within
            1-2 seconds.
          </p>

          <h4 style={headingStyles}>4. Cart Service</h4>
          <p>
            <strong>Data:</strong> PostgreSQL (source of truth) + Redis (hot
            cache)
          </p>
          <p>
            <strong>Why PostgreSQL:</strong> Cart operations need ACID
            guarantees; relational structure (cart → items) supports joins for
            enriched product data.
          </p>
          <p>
            Redis provides sub-millisecond reads because carts are read 10× more
            frequently than written. Cache is hydrated from PostgreSQL on miss
            and invalidated on writes.
          </p>

          <h4 style={headingStyles}>5. Inventory Service</h4>
          <p>
            <strong>Data:</strong> PostgreSQL (source of truth for stock)
          </p>
          <p>
            <strong>Why PostgreSQL:</strong> Stock is the most critical
            resource; it requires strong consistency, row-level pessimistic
            locking (SELECT … FOR UPDATE), and a reserved_qty column to hold
            stock during the checkout→payment window – all natural with
            relational ACID.
          </p>
          <p>
            Redis distributed locks serve as a fast first-line guard before
            hitting the database, dramatically reducing contention.
          </p>

          <h4 style={headingStyles}>6. Order Status Service</h4>
          <p>
            <strong>Data:</strong> MySQL (order lifecycle, status history)
          </p>
          <p>
            <strong>Why MySQL:</strong> Orders are relational and benefit from
            ACID for status transitions and reporting. Simple state machine on
            top of Kafka events.
          </p>

          <h4 style={headingStyles}>7. Checkout Service (Orchestrator)</h4>
          <p>Pure orchestration logic – no own database.</p>
          <p>
            <strong>Steps:</strong> fetch cart → acquire Redis locks per product
            → validate & reserve inventory (PostgreSQL) → create order (MySQL) →
            release locks → return payment URL.
          </p>
          <p>
            After payment, a webhook triggers the final atomic transaction
            (deduct inventory, update order, clear cart, publish Kafka events).
          </p>
          <p>
            Payment Service acts as an anti-corruption layer to the payment
            gateway; its own DB ensures idempotency (order_id as unique key) and
            exactly-once processing.
          </p>

          <h3 style={headingStyles}>Key Design Decisions & Why They Matter</h3>
          <ul>
            <li>
              <strong>Polyglot persistence</strong> – We match each workload to
              the best database rather than forcing one-size-fits-all. This
              avoids heavy-handed workarounds and keeps each service simple.
            </li>
            <li>
              <strong>CDC instead of dual writes</strong> – Product updates flow
              automatically from MongoDB to Elasticsearch and Redis via Kafka.
              This decouples the Product Service from search/caching, guarantees
              at-least-once delivery, and allows independent scaling.
            </li>
            <li>
              <strong>Redis lock + reserved_qty for oversell prevention</strong>{" "}
              – The combination is critical:
              <ul>
                <li>
                  Fast distributed lock rejects concurrent checkouts in
                  milliseconds.
                </li>
                <li>
                  reserved_qty column in PostgreSQL removes stock from the
                  available pool but does not deduct until payment is confirmed.
                  This prevents phantom overselling while allowing graceful
                  timeout & release if the user abandons payment.
                </li>
                <li>
                  The lock auto-expires in 30 seconds, avoiding deadlocks.
                </li>
              </ul>
            </li>
            <li>
              <strong>Kafka event backbone</strong> – All state transitions
              (order.created, payment.success, inventory.updated, order.shipped)
              are published. Consumers for notifications, analytics, warehouse,
              cache invalidation, etc., work independently. This event-driven
              pattern makes the system extensible without changing core logic.
            </li>
            <li>
              <strong>Idempotent payments</strong> – order_id as idempotency
              key, unique constraint on payments table, and webhook signature
              validation guarantee "exactly once" charging, even when the
              gateway retries.
            </li>
          </ul>

          <h3 style={headingStyles}>
            Necessary Improvements Over the Raw Design
          </h3>
          <p>
            While the foundation is solid, I'd recommend these upgrades to make
            the system more robust and simpler to operate:
          </p>

          <p>
            <strong>Explicit Saga for Checkout</strong>
            <br />
            Instead of a monolithic checkout orchestration, we should implement
            a choreographed saga (using Kafka events) with compensating
            transactions. Example: If payment fails after inventory reservation,
            the payment.failed event triggers a compensating action that
            releases reserved_qty automatically, without a background job. This
            simplifies failure handling and removes the need for a separate
            timeout job.
          </p>

          <p>
            <strong>CQRS for Product Details</strong>
            <br />
            Use the existing Elasticsearch index as the read model for product
            details (not just search). The Product Service can then serve fast
            detail pages directly from ES/Redis without hitting MongoDB. Only
            writes go through MongoDB, and CDC updates the read model. This
            lowers latency and reduces load on the catalog database.
          </p>

          <p>
            <strong>Waiting Room for Flash Sales</strong>
            <br />
            Integrate a virtual waiting room (e.g., Cloudflare Waiting Room or
            custom queue) that gates users and releases them in controlled
            batches (e.g., 1,000/sec). Coupled with a fast Redis counter (DECR
            flash_sale:product:remaining) and PostgreSQL SKIP LOCKED on a
            pre-allocated inventory table, we can handle 100K orders/minute
            without overwhelming the database or payment gateway.
          </p>

          <p>
            <strong>Circuit Breakers & Graceful Degradation</strong>
            <br />
            Place circuit breakers (e.g., Netflix Hystrix/Resilience4j) on calls
            to Inventory and Payment services. If the inventory DB is
            temporarily slow, the checkout can degrade by accepting the order
            with a "stock confirmation pending" status instead of failing
            entirely.
          </p>

          <p>
            <strong>Unified Observability</strong>
            <br />
            Add structured logging with correlation IDs across all services, and
            trace every API call end-to-end. Combined with Kafka event tracking,
            this makes debugging distributed checkout issues trivial.
          </p>

          <p>
            <strong>Disaster Recovery Plan</strong>
            <br />
            Adopt a multi-region strategy: synchronous replication for
            transactional databases (strong consistency), asynchronous for
            catalog and search, with automated failover &lt;5 minutes. We
            already have the conceptual separation; we just need the
            infrastructure scripting.
          </p>

          <h3 style={headingStyles}>Why This Design Works for Us</h3>
          <ul>
            <li>
              <strong>Simplicity:</strong> Each service does one thing well,
              using the appropriate data store. The overall flow is easy to
              reason about.
            </li>
            <li>
              <strong>Scale:</strong> The asynchronous, cached architecture
              comfortably handles 100K search queries/sec and 10+ orders/sec,
              with room for 10× peak during flash sales.
            </li>
            <li>
              <strong>Consistency where it counts:</strong> Inventory and
              payments are never eventual; they are guarded by locks and ACID
              transactions.
            </li>
            <li>
              <strong>Evolvability:</strong> New features (recommendations, live
              tracking, loyalty points) can be added by subscribing to existing
              Kafka topics without rewriting core services.
            </li>
          </ul>
        </>
      );
    },
  },
  "food-delivery": {
    overview:
      "A global food delivery platform that will handle 50M users, 1M restaurants, and 10M orders/day with peak bursts of 100K orders/hour. The system must feel instant: <500ms for restaurant search, <2s for checkout, real‑time tracking with 10-20s location updates, and exactly‑once payment processing. The architecture balances availability over consistency for search and tracking, but enforces strong consistency for payments and orders using the right data stores and patterns. We use an event‑driven microservices approach to decouple the core lifecycle, making each piece independently scalable and replaceable.",
    functional: [
      "User Registraton, login, add addresses, add payment methods",
      "Find nearby restaurants by GPS, search by name/cuisine/dish, and filter by rating, price, delivery time. Return results with distance, ETA, and images in <500ms.",
      "Browse categorized menus with customizations; add/remove items in a persistent cart; apply promo codes and see a real-time price breakdown.",
      "Place an idempotent order (exactly-once) with multiple payment methods (card, wallet, cash). Guarantee no double charges or duplicate orders",
      "Notify restaurant to accept/reject; auto-match the best nearby driver using proximity, rating, and vehicle type with a distributed lock to prevent double assignment.",
      "Track order status across its entire lifecycle and view the driver’s live location on a map with dynamic ETA, pushed via WebSocket every 10–20s.",
      "View complete order history; rate and review restaurants and drivers; aggregated ratings update search ranking and driver matching scores.",
    ],
    nfr: [
      {
        k: "Scale",
        v: "50M users, 1M restaurants, 10M orders/day. Peak: 100K orders/hour, 500K concurrent users.",
      },
      {
        k: "Performance",
        v: "Search <500ms, cart ops <100ms, checkout <2s, driver location updates every 10–20s, real-time push <100ms. Images via CDN.",
      },
      {
        k: "CAP",
        v: "Search and tracking are highly available with eventual consistency. Payments and order creation are strongly consistent (ACID) to prevent financial errors.",
      },
      {
        k: "Reliability",
        v: "Exactly-once order processing via idempotency keys. Payment integrity: no double charges, all refunds idempotent. Valid, atomic order state transitions.",
      },
      {
        k: " Scalability & Resilience",
        v: "All stateless services scale horizontally (Kubernetes HPA). Read replicas for DB, Redis cluster for cart/geo. Kafka decouples services; auto-scaling triggered at 70% load.",
      },
      {
        k: "Security & Observability",
        v: "JWT auth, bcrypt passwords, TLS everywhere, rate limiting (100 req/min/user). PCI-DSS compliant tokenized payments. Centralized logging, tracing, and real-time SLO alerts.",
      },
    ],
    note: () => {
      return (
        <>
          <h3 style={headingStyles}>High-Level Architecture & Core Services</h3>
          <p>Our services are grouped around business capabilities:</p>

          <ul>
            <li>
              <strong>User Service</strong> – Manages profiles, addresses,
              payment methods. Stores data in PostgreSQL (strong consistency for
              user-facing financial details).
            </li>

            <li>
              <strong>Search & Discovery Service</strong> – Proximity-based
              restaurant search, full-text on menus, faceted filtering. Backed
              by Elasticsearch for its native geo-distance, full-text, and
              aggregation performance, with Redis caching hot queries (70% cache
              hit, &lt;5ms). Images are served via CDN.
            </li>

            <li>
              <strong>Cart Service</strong> – Ephemeral shopping cart state.
              Entirely in Redis (Hashes with TTL 24h) because cart operations
              must be sub-millisecond, and we don't need durable storage until
              an order is placed.
            </li>

            <li>
              <strong>Order Service</strong> – The heart of the system. Manages
              order lifecycle with PostgreSQL for ACID transactions
              (exactly-once placement, payment integrity). Publishes state
              changes to Kafka so other services react asynchronously.
            </li>

            <li>
              <strong>Payment Service</strong> – Integrates with payment
              gateways (Stripe/Razorpay). Uses the same idempotency key as the
              order to prevent double charges.
            </li>

            <li>
              <strong>Restaurant Service</strong> – Owns the menu and inventory,
              accepts/rejects orders, updates prep status. Consumes Kafka
              events.
            </li>

            <li>
              <strong>Driver Matching Service</strong> – Finds the best
              available driver using Redis GEO commands, scores candidates, and
              uses a distributed lock (SETNX) to prevent double assignment.
            </li>

            <li>
              <strong>Notification Service</strong> – Sends push/email/SMS to
              users, restaurants, and drivers by consuming Kafka events.
            </li>

            <li>
              <strong>WebSocket Gateway</strong> – Maintains persistent
              connections for real-time order status and driver location.
              Subscribes to Redis Pub/Sub channels per order, pushing updates to
              clients in &lt;100ms.
            </li>
          </ul>

          <p>
            All services sit behind an API Gateway that handles authentication,
            rate limiting, and routing.
          </p>

          <h2 style={headingStyles}>
            <span>⚖</span>
            CAP Trade‑off: Availability &gt;&gt; Consistency (with exceptions)
          </h2>
          <p>
            We intentionally favour <strong>availability</strong> for the
            majority of the platform, but enforce{" "}
            <strong>strong consistency</strong> where financial integrity is at
            stake.
          </p>

          <h4 style={headingStyles}>
            🔍 Search & Tracking → Eventual Consistency
          </h4>
          <p>
            Elasticsearch near‑real‑time refresh (~1s) is acceptable. Low
            latency and high availability matter more than strict consistency
            for discovery and driver location.
          </p>

          <h4 style={headingStyles}>
            💳 Payments & Orders → Strong Consistency
          </h4>
          <p>
            PostgreSQL with ACID transactions and unique constraints guarantee
            no double‑charging, no lost orders, and exactly‑once processing.
          </p>

          <p>
            <strong>Result:</strong> We get the speed users expect during
            browsing, and the integrity the business requires during checkout —
            a pragmatic hybrid, not a one‑size‑fits‑all choice.
          </p>

          <h3 style={headingStyles}>Redis for Cart & Driver State</h3>
          <p>
            <strong>Why Redis?</strong>
          </p>

          <ul>
            <li>
              <strong>Cart:</strong> Frequent add/remove operations. Redis Hash
              operates in O(1) and completes in &lt;1ms, vs ~50ms on disk. It
              scales effortlessly to millions of concurrent users. We
              auto-expire inactive carts after 24h and only persist to
              PostgreSQL when an order is placed.
            </li>

            <li>
              <strong>Driver locations:</strong> Real-time geospatial queries
              with GEORADIUS (&lt;10ms) let us instantly find the 5 nearest
              drivers. Batching updates every 10-20s instead of real-time
              reduces write load by 80% without hurting user experience.
            </li>
          </ul>

          <p>
            <strong>Improvement:</strong> We'll use Redis Streams for driver
            location feeds (instead of raw Pub/Sub) to gain durability and allow
            replay for ETA analytics.
          </p>

          <h3 style={headingStyles}>Elasticsearch for Search</h3>
          <p>
            <strong>Why not PostgreSQL/PostGIS?</strong>
            <br />
            While PostGIS can do geo queries, Elasticsearch excels at combining
            geo, full-text, facets, and sorting over millions of documents with
            sub-50ms response times. It also handles sharding by geo-hash out of
            the box, which we'll need as we scale globally. We cache popular
            query results in Redis (TTL 5 min) to reduce ES load by 70%.
          </p>

          <p>
            <strong>Improvement:</strong> For disaster recovery, we keep a
            secondary index in a different region and can fail over to a
            simplified cache-only search if ES becomes unavailable.
          </p>

          <h3 style={headingStyles}>Exactly-Once Order & Payment Processing</h3>
          <p>
            We cannot allow duplicate orders or double charges. The solution is
            a client-generated idempotency key (UUID) sent with every order
            request.
          </p>

          <ul>
            <li>
              The Order Service checks a UNIQUE constraint on the idempotency
              key.
            </li>
            <li>
              The payment gateway also receives the same key, preventing
              duplicate charges even on retries.
            </li>
            <li>
              This design works even if the client resubmits due to network
              timeouts – the second call returns the already-created order. Keys
              expire after 24h.
            </li>
          </ul>

          <p>
            <strong>Why not distributed locks?</strong> A database constraint is
            simpler and as effective, avoiding extra network hops.
          </p>

          <h3 style={headingStyles}>
            Real-Time Tracking with WebSocket + Pub/Sub
          </h3>
          <p>
            Driver app sends location every 10-20s → Kafka (to decouple) → Redis
            Pub/Sub per order → WebSocket Gateway pushes to user.
          </p>
          <p>
            We chose WebSocket for true real-time updates with no polling
            overhead. The Pub/Sub model lets us scale gateways horizontally –
            each gateway simply subscribes to the required channels. Fallback:
            HTTP polling every 10s if WebSocket fails.
          </p>

          <p>
            <strong>Improvement:</strong> We'll add a lightweight ETA
            microservice that consumes driver locations and uses Google Maps
            Distance Matrix with traffic to recalculate ETAs, publishing them to
            the same channel.
          </p>

          <h3 style={headingStyles}>Driver Matching with Distributed Lock</h3>

          <ol>
            <li>
              Use GEORADIUS to get online drivers within 5 km of the restaurant.
            </li>
            <li>Filter by vehicle type, availability, and acceptance rate.</li>
            <li>
              Score: 40% proximity, 30% rating, 20% acceptance rate, 10% idle
              time.
            </li>
            <li>
              Attempt to acquire a short-lived lock on the best driver (SETNX
              lock:driver:&#123;id&#125; EX 60).
            </li>
            <ul>
              <li>
                If acquired, send the request; if rejected/unavailable, cascade
                to next.
              </li>
            </ul>
          </ol>

          <p>
            This guarantees no two orders get the same driver simultaneously,
            and the 60-second expiry prevents deadlocks if the driver app
            crashes.
          </p>

          <h3 style={headingStyles}>Scalability & Operational Highlights</h3>

          <ul>
            <li>
              <strong>Auto-scaling:</strong> Kubernetes HPA scales API services
              based on load; we pre-warm 30 minutes before lunch/dinner peaks.
            </li>

            <li>
              <strong>Database:</strong> Primary-Replica setup for PostgreSQL;
              pgBouncer for connection pooling; Redis Cluster sharded by user ID
              for cart and geo data.
            </li>

            <li>
              <strong>Kafka:</strong> Buffers order events so spikes don't
              overwhelm downstream services. All consumers are idempotent (by
              event ID).
            </li>

            <li>
              <strong>CDN:</strong> All images cached for 30 days, reducing
              origin hits by 95%.
            </li>

            <li>
              <strong>Geo-sharding:</strong> As we expand, the restaurant index
              and critical services will be partitioned by region to keep
              latency low and stay compliant with data residency laws.
            </li>
          </ul>
          <h5 style={headingStyles}>Additional improvements we’ve built in:</h5>
          <ul>
            <li>
              Circuit breakers on external payment and mapping APIs, with
              graceful degradation (e.g., cached ETA if live traffic is
              unavailable).
            </li>
            <li>
              Dead‑letter queues in Kafka for events that fail repeatedly, with
              manual replay capability.
            </li>
            <li>
              Feature flags to gradually rollout new matching algorithms or UI
              changes without redeployment.
            </li>
          </ul>
          <h4 style={headingStyles}>Summary</h4>
          <p>
            This design delivers a snappy, reliable, and globally scalable food
            delivery platform by:
          </p>
          <ul>
            <li>
              Using the right data store for each task (Redis for speed,
              PostgreSQL for consistency, Elasticsearch for search).
            </li>

            <li>
              Keeping the payment and order path strictly consistent with
              idempotency keys and ACID.
            </li>

            <li>
              Making everything else event-driven and eventually consistent, so
              no single component blocks the user.
            </li>

            <li>
              Applying caching, batching, and sharding to handle 500K concurrent
              users during peak hours.
            </li>
          </ul>
        </>
      );
    },
  },
  "email-system": {
    overview: "A cloud‑scale email platform (similar to Gmail)",
    functional: [
      "User should be able to create a mailing account with unique email address",
      "Users can compose and send emails to one or more recipients (To, Cc, Bcc)",
      "Users can view their Inbox, Sent, Drafts, Spam, trash folders and create custom labels/folders",
      "Users should be able to send attachments (images, docs, PDFs up to 25MB per email)",
      "Support spam filtering, policy checks (PASS/FAIL/UNKNOWN), virus scanning",
      "Reliable email delivery with retry mechanisms, bounce handling, delivery status notifications",
    ],
    nfr: [
      {
        k: "Scale",
        v: "1.8B+ users, sending billions of emails/day, storing petabytes of data.",
      },
      {
        k: "CAP",
        v: "Guarantee Availability >> Consistency (CAP), with strong per‑user consistency (no duplicate email_id in a single mailbox).",
      },
      {
        k: "Durability",
        v: "Provide 11 9’s(99.999999999) durability for stored emails, reliable delivery with retries, and fast search/threading.",
      },
    ],
    note: () => {
      return (
        <>
          <h2 style={headingStyles}>
            Reliable Outbound Delivery: The Outbox Pattern
          </h2>
          <p>
            A user’s “Send” must feel instant, but actual SMTP delivery can fail
            transiently. If we write to Kafka before persisting the email and
            the server crashes, we lose the email forever.
          </p>
          <h5>What we do:</h5>
          <ol>
            <li>
              <strong>Database Write:</strong> Write to Outbox DB first (durable{" "}
              <code>INSERT</code>).
            </li>
            <li>
              <strong>Kafka Broadcast:</strong> Then publish a reference (
              <code>email_id</code>) to Kafka <code>email.outbound</code>.
            </li>
            <li>
              <strong>Worker Processing:</strong> SMTP workers pick up the job,
              deliver, and delete from Outbox only on success.
            </li>
          </ol>
          <h5 style={headingStyles}>Result:</h5>
          <ul>
            <li>
              <strong>At‑least‑once delivery:</strong> even if any service
              crashes.
            </li>
            <li>
              <strong>Outbox persistent retry queue:</strong> we retry with
              exponential backoff (1 min, 5 min, 15 min … up to 10 attempts over
              24h).
            </li>
            <li>
              <strong>Permanent failures:</strong> bounce notification + move to
              a Dead Letter Queue for operations investigation.
            </li>
            <li>
              <strong>Idempotency guarantee:</strong> guaranteed by the
              RFC‑standard <code>Message-ID</code> header – the receiving server
              deduplicates.
            </li>
          </ul>
          <h4 style={headingStyles}>Why not simple Kafka directly?</h4>
          <p>
            Kafka is great for async, but its retention is limited. The Outbox
            DB guarantees we never lose an unsent email across upgrades,
            restarts, or crashes.
          </p>
          <h2 style={headingStyles}>SLA‑Based Priority Queues</h2>
          <p>
            All emails are not equal. A user expects a message to their
            colleague in the same domain to arrive almost instantly. A
            newsletter can wait.
          </p>
          <h5 style={headingStyles}>What we do:</h5>
          <p>
            Outbox Delivery Orchestrator classifies each outbound email into
            three priority tiers based on simple, fast‑to‑evaluate rules:
          </p>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Priority</th>
                <th style={tableCellStyles}>Criteria</th>
                <th style={tableCellStyles}>SLA (delivery time)</th>
                <th style={tableCellStyles}>Workers</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>HIGH</strong>
                </td>
                <td style={tableCellStyles}>Same domain OR known contact</td>
                <td style={tableCellStyles}>&lt; 1 minute</td>
                <td style={tableCellStyles}>50 dedicated</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>NORMAL</strong>
                </td>
                <td style={tableCellStyles}>
                  External first‑time contact (no urgency)
                </td>
                <td style={tableCellStyles}>~ 5 minutes</td>
                <td style={tableCellStyles}>100 (bulk)</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>LOW</strong>
                </td>
                <td style={tableCellStyles}>Bulk / newsletter / marketing</td>
                <td style={tableCellStyles}>~ 30 minutes</td>
                <td style={tableCellStyles}>20 (rate‑limited)</td>
              </tr>
            </tbody>
          </table>
          <p>
            We route to separate Kafka topics (email.smtp.high/normal/low), each
            with independently scalable consumer groups. This:
          </p>
          <ul>
            <li>
              <strong>Improves UX:</strong> for important emails (fast delivery
              for known contacts).
            </li>
            <li>
              <strong>Prevents bulk traffic:</strong> from starving real‑time
              emails (resource isolation).
            </li>
            <li>
              <strong>Enforces rate limits:</strong> on low‑priority traffic to
              protect sender reputation.
            </li>
          </ul>
          <h3 style={headingStyles}>Kafka as Asynchronous Backbone</h3>
          <h5 style={headingStyles}>Why:</h5>
          <p>
            A synchronous, request‑response flow from “Send” to actual SMTP
            delivery would tie up API threads, hurt latency, and create tight
            coupling.
          </p>
          <h5 style={headingStyles}>What we do:</h5>
          <ul>
            <li>
              <strong>Event-driven decoupling:</strong> Every step beyond the
              initial user API call is decoupled via Kafka topics (
              <code>email.outbound</code>, <code>email.inbound</code>,{" "}
              <code>email.indexed</code>, <code>email.received</code>).
            </li>
            <li>
              <strong>Independent scaling:</strong> Services can scale
              independently: more SMTP workers during peak, more indexers when
              search load spikes.
            </li>
            <li>
              <strong>Optimistic UI response:</strong> The user gets a{" "}
              <code>200 OK</code> immediately after the Outbox insert (email
              appears in “Sent” folder optimistically).
            </li>
          </ul>
          <h5 style={headingStyles}>Important</h5>
          <p>
            We never place the full email body in Kafka. Messages contain only
            metadata (email_id, recipient list, priority). The SMTP worker
            fetches the body from the database. This keeps Kafka lightweight and
            avoids the 1MB message size limit.
          </p>
          <h2 style={headingStyles}> Mailbox Database Sharding</h2>
          <h4>Why:</h4>
          <p>
            With 1.8B users and trillions of emails, no single database can hold
            all inboxes.
          </p>
          <h5 style={headingStyles}>What we do:</h5>
          <ul>
            <li>
              <strong>Database sharding:</strong> <code>mailbox_items</code>{" "}
              table is sharded by <code>user_id</code> (consistent hash).
            </li>
            <li>
              <strong>Single-shard locality:</strong> All emails belonging to
              one user live on the same physical shard. This makes folder
              listing (
              <code>SELECT ... WHERE user_id = X AND folder = 'INBOX'</code>)
              extremely efficient – a single shard query.
            </li>
            <li>
              <strong>Query routing:</strong> Cross‑user queries (like global
              search) go through Elasticsearch, not the DB.
            </li>
          </ul>
          <h4 style={headingStyles}>CAP considerations:</h4>
          <ul>
            <li>
              <strong>CAP theorem alignment:</strong> The system is AP
              (Availability + Partition tolerance) overall.
            </li>
            <li>
              <strong>Single-user consistency:</strong> For a single user, we
              enforce strong consistency on their shard: no duplicate{" "}
              <code>email_id</code>, writes are immediately visible.
            </li>
            <li>
              <strong>Network partition behavior:</strong> In a network
              partition, a user may see a slightly stale view from a read
              replica (acceptable), but their own writes are always consistent
              on the master.
            </li>
          </ul>
          <h3 style={headingStyles}> Full‑Text Search with Elasticsearch</h3>
          <h5 style={headingStyles}>Why:</h5>
          <p>
            A relational <code>LIKE</code> query over petabytes of text is
            impossible at scale. Elasticsearch provides:
          </p>
          <ul>
            <li>
              <strong>Sub‑100ms queries:</strong> even on trillions of
              documents.
            </li>
            <li>
              <strong>Stemming &amp; ngram:</strong> for typo‑tolerant
              autocomplete (“meeting” matches “meet”).
            </li>
            <li>
              <strong>Faceted filters:</strong> (folder, date range, has
              attachment) without extra DB load.
            </li>
          </ul>
          <h5 style={headingStyles}>How:</h5>
          <p>
            A dedicated <code>email.indexed</code> Kafka topic feeds new/updated
            emails to Elasticsearch asynchronously. Search results return only
            email_id + snippet; the full email is fetched from the user’s DB
            shard.
          </p>
          <h3 style={headingStyles}>Attachment Handling</h3>
          <h4 style={headingStyles}>Why:</h4>
          <p>
            Attachments are large, immutable blobs. Storing them in a database
            would cripple performance and cost.
          </p>
          <h5 style={headingStyles}>What we do:</h5>
          <ul>
            <li>
              <strong>Direct S3 uploads:</strong> Users upload attachments
              directly to S3 via pre‑signed URLs, bypassing our servers.
            </li>
            <li>
              <strong>Metadata mapping:</strong> The upload returns an{" "}
              <code>attachment_id</code> and S3 URL, which is linked to the
              email.
            </li>
            <li>
              <strong>Asynchronous virus scanning:</strong> Virus scanning
              (ClamAV) runs asynchronously before the attachment can be shared;
              infected files are blocked.
            </li>
            <li>
              <strong>Lifecycle policies:</strong> Automatically move old
              attachments to cold storage (Glacier) after 1 year, cutting costs
              by 90%.
            </li>
          </ul>
          <h3 style={headingStyles}>Thread Detection & Caching</h3>
          <h5 style={headingStyles}>Why:</h5>
          <p>
            Grouping emails into conversations (threads) is a core UX feature.
            Querying the database for the parent thread_id on every new reply
            adds latency.
          </p>
          <h5>What we do:</h5>
          <ul>
            <li>
              <strong>Standard header parsing:</strong> We check standard
              headers (<code>In‑Reply‑To</code>, <code>References</code>) that
              contain the original <code>Message‑ID</code>.
            </li>
            <li>
              <strong>Redis routing cache:</strong> A Redis cache maps{" "}
              <code>Message‑ID</code> &rarr; <code>thread_id</code> with a 7‑day
              TTL, covering 95% of active threads.
            </li>
            <li>
              <strong>Fallback mechanism:</strong> Cache miss? We fall back to a
              DB query; then cache the result.
            </li>
            <li>
              <strong>Normalized storage:</strong> Thread metadata (participant
              list, last update) is stored in a small <code>threads</code>{" "}
              table, not duplicated in every email.
            </li>
          </ul>
          <h2 style={headingStyles}>Read Replicas for Scale</h2>
          <h5 style={headingStyles}>Why:</h5>
          <p>
            Writes (incoming emails) are far less frequent than reads (loading
            inbox, searching). We separate the load.
          </p>
          <h5 style={headingStyles}>What we do:</h5>
          <ul>
            <li>
              <strong>Shard topology:</strong> Each shard has 1 master (all
              writes) and multiple read replicas.
            </li>
            <li>
              <strong>Read offloading:</strong> Inbox listing, thread views, and
              search result fetching go to replicas.
            </li>
            <li>
              <strong>Consistency trade-off:</strong> Replication lag is kept
              under 1 second, which is acceptable for email viewing (CAP:
              availability &gt; strict consistency).
            </li>
          </ul>
          <h2 style={headingStyles}>Simplified Data Model</h2>
          <p>We keep entity definitions minimal; the core tables are:</p>
          <p>
            <strong>Users:</strong> quota, credentials
          </p>
          <p>
            <strong>Mailbox_items:</strong> (user_id, email_id, folder,
            metadata, snippet) – sharded by user_id
          </p>
          <p>
            <strong>Outbox:</strong> durable pending sends (user_id, email_id,
            retry_count, status)
          </p>
          <p>
            <strong>Threads:</strong> (thread_id, subject, participants,
            email_ids[], last_updated)
          </p>
          <p>
            <strong>Attachments:</strong> (attachment_id, email_id, s3_url,
            virus_status)
          </p>
          <p>
            All tables use UUIDs for global uniqueness, enabling horizontal
            sharding without collisions.
          </p>
          <h2 style={headingStyles}>
            Reliability & Failure Handling (At a Glance)
          </h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Failure Scenario</th>
                <th style={tableCellStyles}>Mitigation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Compose service crash before send</strong>
                </td>
                <td style={tableCellStyles}>
                  Drafts auto‑saved every 30 sec to Draft DB
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Server crash after “Send” click</strong>
                </td>
                <td style={tableCellStyles}>
                  Outbox DB write is synchronous; email survives
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>
                    Transient SMTP error (e.g., recipient server down)
                  </strong>
                </td>
                <td style={tableCellStyles}>
                  Exponential backoff retries from Outbox (up to 24h)
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Permanent SMTP failure</strong>
                </td>
                <td style={tableCellStyles}>
                  Move to DLQ, send bounce notification to sender
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Duplicate delivery</strong>
                </td>
                <td style={tableCellStyles}>
                  Receiving server deduplicates by Message‑ID header
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Spam flood / phishing</strong>
                </td>
                <td style={tableCellStyles}>
                  Multi‑stage pipeline: IP reputation &rarr; SPF/DKIM/DMARC
                  &rarr; Bayesian content analysis &rarr; link/attachment scan
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Data corruption or disk failure</strong>
                </td>
                <td style={tableCellStyles}>
                  S3 11 9’s durability; DB replicas with point‑in‑time recovery
                </td>
              </tr>
            </tbody>
          </table>
          <h2 style={headingStyles}>Potential Improvements</h2>
          <ol>
            <li>
              <strong>Multi‑Region Active‑Active Setup</strong>
              <ul>
                <li>
                  Place user shards geographically to reduce latency (e.g., US,
                  EU, Asia).
                </li>
                <li>
                  Use asynchronous cross‑region replication for mailbox data
                  (eventual consistency across regions).
                </li>
                <li>
                  <strong>Why:</strong> Single‑region failure would affect all
                  users; multi‑region gives disaster recovery and lower latency.
                </li>
              </ul>
            </li>
            <li>
              <strong>Autoscaling Based on Queue Depth</strong>
              <ul>
                <li>
                  Tie the number of SMTP workers and Elasticsearch indexers to
                  the depth of their respective Kafka topics.
                </li>
                <li>
                  <strong>Why:</strong> Avoid over‑provisioning and reduce cost
                  during off‑peak, while maintaining SLAs during bursts.
                </li>
              </ul>
            </li>
            <li>
              <strong>Enhanced Anti‑Abuse / Sender Reputation Engine</strong>
              <ul>
                <li>
                  Build a dedicated service that tracks delivery success rates,
                  bounce ratios, and spam complaints per user and per domain.
                </li>
                <li>
                  Dynamically adjust rate limits and priority (throttle bad
                  senders).
                </li>
                <li>
                  <strong>Why:</strong> Protects our IPs from blacklisting and
                  improves deliverability for good users.
                </li>
              </ul>
            </li>
            <li>
              <strong>Unified Observability &amp; SLA Dashboards</strong>
              <ul>
                <li>
                  Add real‑time monitoring for: Outbox queue length, delivery
                  latency per priority tier, spam false‑positive rate, ES
                  indexing lag.
                </li>
                <li>
                  <strong>Why:</strong> A CTO must know instantly if the 99th
                  percentile delivery time for HIGH priority emails exceeds 1
                  minute.
                </li>
              </ul>
            </li>
            <li>
              <strong>Cost Optimization for Attachments</strong>
              <ul>
                <li>
                  Implement deduplication of attachments (hash‑based) across
                  users to avoid storing the same viral PDF thousands of times.
                </li>
                <li>
                  <strong>Why:</strong> Significant reduction in S3 storage
                  costs.
                </li>
              </ul>
            </li>
            <li>
              <strong>
                Security – Encryption at Rest &amp; Field‑Level Encryption
              </strong>
              <ul>
                <li>
                  Encrypt sensitive metadata (subject, body) with per‑user keys
                  managed in a KMS.
                </li>
                <li>
                  <strong>Why:</strong> Data privacy regulations and customer
                  trust.
                </li>
              </ul>
            </li>
          </ol>
          <h2 style={headingStyles}>Summary</h2>
          <ul>
            <li>
              <strong>Outbox pattern:</strong> ensures zero data loss on sends,
              combined with Kafka’s decoupling for enormous throughput.
            </li>
            <li>
              <strong>Priority queues:</strong> align technical resources with
              user expectations (fast for known contacts, slow for bulk).
            </li>
            <li>
              <strong>Sharding by user_id:</strong> turns huge datasets into
              many small, manageable databases where 99% of queries hit exactly
              one shard.
            </li>
            <li>
              <strong>Elasticsearch:</strong> offloads expensive full‑text
              searches from the OLTP database.
            </li>
            <li>
              <strong>Blob storage (S3):</strong> for attachments keeps the main
              database lean and cheap.
            </li>
          </ul>
        </>
      );
    },
  },
  "rate-limiting": {
    overview:
      "A production‑ready rate limiting design for an API platform processing 1M requests per second. The solution must enforce configurable limits per client tier with ultra‑low latency (<5ms) and favour availability over strict consistency. Every design decision is explained, and improvements over typical patterns are highlighted.",
    functional: [
      "Limit requests by user ID, API key, or IP within a time window.",
      "Rules must be updated at runtime, no redeployment.",
      "Return HTTP 429 with Retry-After on limit breach.",
      "Different limits per client tier (Free: 100/min, Premium: 1000/min).",
      "Granular limits per endpoint and per subject.",
    ],
    nfr: [
      {
        k: "Scale",
        v: "1M rps across distributed API Gateways.",
      },
      {
        k: "CAP",
        v: "Availability >> Consistency (occasional slight over‑limit acceptable).",
      },
      {
        k: "Latency",
        v: "<5ms added by the rate limiter.",
      },
    ],
    note: () => {
      return (
        <>
          <h2 style={headingStyles}>Design Decisions</h2>
          <h3 style={headingStyles}>Algorithm: Token Bucket</h3>
          <p>
            <strong>
              Token Bucket is the single algorithm for all rate limits.
            </strong>
          </p>
          <h5>Why?</h5>
          <ul>
            <li>
              <strong>Handles bursts naturally:</strong> a user can consume all
              tokens in one second (batch operations), then refill smoothly.
            </li>
            <li>
              <strong>No boundary problem:</strong> unlike fixed windows, it
              never allows double the limit in two adjacent seconds.
            </li>
            <li>
              <strong>Industry proven:</strong> used by AWS API Gateway, Stripe,
              and GitHub at massive scale.
            </li>
            <li>
              <strong>Simple to reason about:</strong> two numbers (tokens and
              last refill timestamp) per bucket.
            </li>
          </ul>
          <p>
            Other algorithms (Fixed Window, Sliding Window Log, Leaky Bucket)
            were rejected for boundary inaccuracy, high memory cost, or
            queue‑induced latency.
          </p>
          <h3 style={headingStyles}>Redis with Atomic Lua</h3>
          <p>
            <strong>Choice:</strong> All token bucket state resides in Redis,
            accessed via a single atomic Lua script.
          </p>
          <h5 style={headingStyles}>Why?</h5>
          <ul>
            <li>
              <strong>Atomicity:</strong> The check‑and‑consume operation runs
              as one Redis command, preventing race conditions when dozens of
              API Gateway instances read/modify the same bucket simultaneously.
            </li>
            <li>
              <strong>Centralised truth:</strong> All gateway instances query
              the same Redis cluster, guaranteeing a consistent view.
            </li>
            <li>
              <strong>Latency &lt;1ms:</strong> Redis in‑memory operations
              easily meet the 5ms budget, even with Lua execution.
            </li>
            <li>
              <strong>No local state:</strong> API Gateways remain stateless,
              enabling horizontal scaling without coordination.
            </li>
          </ul>
          <h3 style={headingStyles}>Policy Storage & Runtime Updates</h3>
          <p>
            <strong>Choice:</strong> Rules stored in PostgreSQL, cached in Redis
            with write‑through and pub/sub invalidation.
          </p>
          <h5 style={headingStyles}>Why?</h5>
          <ul>
            <li>
              <strong>Runtime configurability:</strong> An admin CRUD API
              updates the DB immediately; cache is updated in the same
              transaction.
            </li>
            <li>
              <strong>Near‑instant propagation:</strong> A Redis pub/sub message
              (<code>policy_update</code>) forces all gateway instances to
              invalidate their local policy cache, reducing rule propagation
              from hours to &lt;1 second.
            </li>
            <li>
              <strong>Resilience:</strong> If Redis cache is cold, a quick DB
              query (indexed) retrieves the rule; TTL ensures eventual refresh.
            </li>
          </ul>
          <h3 style={headingStyles}>Availability &gt;&gt; Consistency</h3>
          <p>
            <strong>Choice:</strong> Fail open with a circuit breaker when Redis
            is unavailable.
          </p>
          <h5 style={headingStyles}>Why?</h5>
          <ul>
            <li>
              <strong>Business priority:</strong> The business requirement
              prioritises availability – rejecting all traffic (fail closed) is
              worse than allowing occasional un‑enforced requests.
            </li>
            <li>
              <strong>Circuit breaker:</strong> Circuit breaker prevents
              cascading failure: after 10 consecutive Redis errors, the limiter
              skips checks for 30 seconds, logs an alert, and resumes normal
              operation when Redis recovers.
            </li>
            <li>
              <strong>CAP trade‑off:</strong> Slight over‑limit during Redis
              outages is explicitly acceptable per the CAP trade‑off.
            </li>
          </ul>
          <h2 style={headingStyles}>Architecture</h2>
          <ul>
            <li>
              <strong>API Gateway:</strong> handles authentication, extracts the
              subject (user ID / API key / IP), and invokes the rate limiter.
            </li>
            <li>
              <strong>Redis Cluster:</strong> is sharded by <code>user_id</code>{" "}
              (consistent hashing) to distribute the 1M rps load across multiple
              nodes.
            </li>
            <li>
              <strong>Policy DB:</strong> stores the authoritative rules; the
              admin service writes to it directly.
            </li>
          </ul>
          <h3 style={headingStyles}>Policy Rules (PostgreSQL)</h3>
          <pre>
            <code>
              CREATE TABLE rate_limit_rules ( rule_id UUID PRIMARY KEY,
              subject_type TEXT NOT NULL, -- USER, API_KEY, IP, TIER, GLOBAL
              subject_value TEXT NOT NULL, -- e.g. 'user123', 'PREMIUM', '*'
              endpoint TEXT NOT NULL, -- e.g. '/api/login', '*' capacity INT NOT
              NULL, -- max tokens in bucket refill_rate DECIMAL NOT NULL,--
              tokens added per second enforce_by TEXT DEFAULT 'USER', created_at
              TIMESTAMPTZ ); CREATE INDEX idx_rule_lookup ON
              rate_limit_rules(subject_type, subject_value, endpoint);
            </code>
          </pre>
          <ul>
            <li>
              <strong>Matching logic:</strong> Rules are matched with
              most‑specific‑first logic (endpoint ‘/api/login’ beats ‘*’; user
              rule beats tier rule).
            </li>
            <li>
              <strong>Bucket definition:</strong> <code>capacity</code> and{" "}
              <code>refill_rate</code> directly define the token bucket
              parameters.
            </li>
          </ul>
          <h3 style={headingStyles}>Redis Structures</h3>
          <h5 style={headingStyles}>Token Bucket (Hash)</h5>
          <p>
            <strong>Redis Key Structure:</strong>{" "}
            <code>rl:&#123;subject&#125;:&#123;endpoint&#125;</code>
          </p>
          <p>Fields:</p>
          <ul>
            <li>
              <strong>tokens:</strong> current token count
            </li>
            <li>
              <strong>last_refill:</strong> Unix timestamp of last refill
            </li>
          </ul>
          <p>TTL: 1 hour (auto‑cleanup inactive buckets)</p>
          <h5 style={headingStyles}>Policy Cache (String, JSON)</h5>
          <p>
            <strong>Policy Cache Key Structure:</strong>{" "}
            <code>policy:&#123;subject&#125;:&#123;endpoint&#125;</code>
          </p>
          <p>
            <strong>Policy Cache Value Payload:</strong>{" "}
            <code>{`"capacity":100,"refill_rate":10,"enforce_by":"USER"`}</code>
          </p>
          <p>
            <strong>TTL Configuration:</strong> 1 hour (with pub/sub immediate
            invalidation)
          </p>
          <h5 style={headingStyles}>Pub/Sub Channel</h5>
          <p>
            <strong>Channel/Topic:</strong> <code>policy_updates</code> –
            carries <code>rule_id</code> when a rule changes, prompting all
            gateways to drop local policy cache.
          </p>
          <h2 style={headingStyles}>Request Flow (Token Bucket)</h2>
          <ol>
            <li>
              <strong>Client Request:</strong> Client sends{" "}
              <code>GET /api/users</code> with{" "}
              <code>Authorization: Bearer &lt;JWT&gt;</code>.
            </li>
            <li>
              <strong>Authentication:</strong> API Gateway authenticates,
              extracts <code>user_id = "user123"</code>.
            </li>
            <li>
              <strong>Policy Lookup (cached):</strong>
              <ul>
                <li>
                  Check local in‑memory cache (L1, 30s TTL) &rarr; if miss,
                  fetch from Redis <code>policy:user123:/api/users</code>.
                </li>
                <li>
                  If Redis miss &rarr; query DB (indexed), store in Redis +
                  local cache.
                </li>
              </ul>
            </li>
            <li>
              <strong>Token Check (Redis Lua):</strong>
              <p>
                Execute a Lua script atomically on the Redis shard responsible
                for user123:
              </p>
              <pre>
                <code>
                  local key = KEYS[1] local capacity = tonumber(ARGV[1]) local
                  refill_rate = tonumber(ARGV[2]) local now = tonumber(ARGV[3])
                  local bucket = redis.call('HMGET', key, 'tokens',
                  'last_refill') local tokens = tonumber(bucket[1]) or capacity
                  local last = tonumber(bucket[2]) or now local refilled =
                  math.min(capacity, tokens + (now - last) * refill_rate) if
                  refilled &gt;= 1 then redis.call('HMSET', key, 'tokens',
                  refilled - 1, 'last_refill', now) redis.call('EXPIRE', key,
                  3600) return 1 -- allowed else return 0 -- rejected end
                </code>
              </pre>
              <p>Returns 1 (allow) or 0 (reject).</p>
            </li>
            <li>
              <strong>Allowed:</strong> Forward to backend, return response with
              headers:
              <pre>
                <code>
                  X-RateLimit-Limit: 100 X-RateLimit-Remaining: floor(tokens -
                  1) X-RateLimit-Reset: now + ceil((1 - remaining) /
                  refill_rate)
                </code>
              </pre>
            </li>
            <li>
              <strong>Rejected:</strong> Return{" "}
              <code>429 Too Many Requests</code> with:
              <pre>
                <code>
                  Retry-After: ceil((1 - current_tokens) / refill_rate) JSON
                  body:{" "}
                  {` "error": "rate_limit_exceeded", "retry_after_seconds": 2 `}
                </code>
              </pre>
            </li>
          </ol>
          <p>
            Multi‑tier enforcement: If the user has both a per‑user rule and a
            per‑IP rule, the limiter checks both (using different Redis keys)
            and rejects as soon as any limit is breached.
          </p>
          <h2 style={headingStyles}>Scaling & Resilience</h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Technique</th>
                <th style={tableCellStyles}>Implementation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Horizontal API Gateways</strong>
                </td>
                <td style={tableCellStyles}>
                  Stateless instances behind a load balancer, scale
                  automatically based on CPU/request latency.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Redis Cluster</strong>
                </td>
                <td style={tableCellStyles}>
                  Shard by <code>user_id</code> (consistent hashing). Master +
                  replicas for read scaling. All writes (Lua) go to master;
                  strong consistency within a shard.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Connection Optimisation</strong>
                </td>
                <td style={tableCellStyles}>
                  Connection pooling (50 connections per gateway), pipelining
                  for batch checks when checking multiple subjects (e.g., user +
                  IP).
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Policy Cache</strong>
                </td>
                <td style={tableCellStyles}>
                  Two‑level cache: local memory (30s TTL) + Redis (1h TTL).
                  Pub/sub invalidates local caches instantly on rule change,
                  achieving &lt;1s propagation globally.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Graceful Degradation</strong>
                </td>
                <td style={tableCellStyles}>
                  Redis unavailable &rarr; circuit breaker opens after 10
                  failures; rate limiter allows all requests (fail open) and
                  logs alert. After 30s, half‑open test resumes normal checks.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Monitoring</strong>
                </td>
                <td style={tableCellStyles}>
                  Track per‑endpoint rejection rate, Redis p99 latency, circuit
                  breaker state. Alert if rejection rate &gt;5% (potential
                  attack) or Redis latency &gt;10ms.
                </td>
              </tr>
            </tbody>
          </table>
          <h1 style={headingStyles}>Improvements Made to Original Design</h1>
          <ul>
            <li>
              <strong>Single algorithm:</strong> Avoids complexity of multiple
              algorithms; Token Bucket handles all use cases.
            </li>
            <li>
              <strong>Two‑level policy cache:</strong> Adding a short‑lived
              local cache cuts policy lookup latency to near‑zero (critical for
              &lt;5ms budget).
            </li>
            <li>
              <strong>Explicit pub/sub invalidation:</strong> Ensures runtime
              rule changes propagate in under a second, not after an hour‑long
              TTL.
            </li>
            <li>
              <strong>Fail‑open with circuit breaker:</strong> Clearly defined
              availability‑first strategy, aligned with the CAP requirement.
            </li>
            <li>
              <strong>Redis cluster sharding by subject:</strong> Distributes
              the 1M rps write load evenly, avoiding hot spots.
            </li>
            <li>
              <strong>Simplified Redis schema:</strong> Only the token bucket
              hash is needed for runtime state; sliding window logs are not
              stored, saving memory and cost.
            </li>
            <li>
              <strong>Unified enforcement:</strong> Multi‑tier checks return the
              most restrictive <code>Retry-After</code>, so clients always know
              when to retry safely.
            </li>
          </ul>
          <h2 style={headingStyles}>Conclusion</h2>
          <p>
            Proposed design uses the Token Bucket algorithm backed by atomic
            Redis Lua scripts to enforce rate limits with &lt;5ms latency, burst
            friendliness, and horizontal scale. Policy changes propagate in
            under a second through a write‑through cache and pub/sub, and the
            system remains available even when Redis is temporarily down. This
            architecture is a simplified, battle‑tested approach that meets all
            functional and non‑functional requirements while being easy to
            operate and evolve.
          </p>
          <br />
          <iframe
            src="https://www.interviewwithbunny.com/rate-limiter-visualizer.html"
            width="100%"
            height="600px"
            style={{ border: "none" }}
            title="Rate Limiter"
          ></iframe>
        </>
      );
    },
  },
  "notification-system": {
    overview:
      "A multi-channel notification platform (email, SMS, push, in-app) that must handle 1M+ notifications/min at peak, guarantee at-least-once delivery, and provide real-time delivery for critical messages (<10s). The core design uses an event-driven, priority‑queued architecture with a transactional outbox pattern to prevent message loss, and exactly‑once semantics at the user level through idempotent consumers.",
    functional: [
      "Support multiple delivery channels (email, SMS, push notifications, in-app notifications)",
      "Create, update, and manage notification templates with variables/placeholders",
      "Support user preferences per channel and notification type (promotional, transactional, alerts)",
      "Support immediate and scheduled notification delivery (send now or schedule for future)",
      "Track delivery status for each notification (PENDING, SCHEDULED, SENT, DELIVERED, FAILED, CANCELLED)",
      "Support bulk notifications (campaigns, announcements) with rate limiting",
      "Provide reporting and analytics (delivery rates, open rates, click rates, failures)",
      "Retry mechanism for failed deliveries with exponential backoff",
    ],
    nfr: [
      {
        k: "Scale",
        v: "1M+ notifications/min during peak (Black Friday, breaking news alerts)",
      },
      {
        k: "CAP",
        v: "Availability >> Consistency (eventual consistency for delivery status acceptable)",
      },
      {
        k: "Reliability",
        v: "At-least-once delivery guarantee (no notification should be lost), retry failed deliveries",
      },
      {
        k: "Latency",
        v: "High-priority notifications (OTP) delivered within 5-10s delay for transactional notifications acceptable",
      },
    ],
    note: () => {
      return (
        <>
          <p>
            Everything from API call to provider send is asynchronous after the
            initial DB write, using Kafka as the scalable message bus.
          </p>
          <h3 style={headingStyles}>
            Guaranteed Delivery — Transactional Outbox Pattern
          </h3>
          <h3 style={headingStyles}>Problem</h3>
          <p>
            A naive “write DB, then publish to Kafka” can lose notifications if
            one write succeeds and the other fails.
          </p>

          <h3 style={headingStyles}>Solution</h3>
          <p>
            We atomically write the notification and an outbox record in a
            single DB transaction. A separate CDC (Change Data Capture) poller
            reads unpublished outbox rows and publishes them to Kafka. Only
            after Kafka confirms, the row is marked as published.
          </p>

          <h3 style={headingStyles}>Why</h3>
          <p>
            This gives us at‑least‑once delivery — if the DB commit succeeds,
            the message will eventually reach Kafka, even if the publisher
            crashes. Combined with idempotent consumers, users receive the
            notification exactly once.
          </p>
          <h2 style={headingStyles}>
            Prioritised Asynchronous Processing via Kafka
          </h2>
          <h3 style={headingStyles}>Why Kafka?</h3>
          <p>
            It decouples ingestion from delivery, handles massive throughput
            (millions of messages/sec), and allows multiple independent consumer
            groups per channel and priority.
          </p>
          <h4 style={headingStyles}>Topics layout:</h4>
          <ul>
            <li>
              <strong>
                <code>notifications.critical.&#123;channel&#125;</code>:
              </strong>{" "}
              OTP, security alerts (dedicated 10‑20 workers, bypass rate
              limiter)
            </li>
            <li>
              <strong>
                <code>notifications.standard.&#125;channel&#125;</code>:
              </strong>{" "}
              Order confirmations, receipts (20‑30 workers, 5‑min SLA)
            </li>
            <li>
              <strong>
                <code>notifications.promotional.&#123;channel&#125;</code>:
              </strong>{" "}
              Marketing (5‑10 workers, 30‑min SLA)
            </li>
            <li>
              <strong>
                <code>notifications.bulk.&#123;channel&#125;</code>:
              </strong>{" "}
              Massive campaigns (rate‑limited, low priority)
            </li>
            <li>
              <strong>
                <code>notifications.retry</code>:
              </strong>{" "}
              Failed deliveries with exponential back‑off
            </li>
            <li>
              <strong>
                <code>notifications.dlq</code>:
              </strong>{" "}
              Dead letter queue for manual intervention
            </li>
          </ul>
          <p>
            This ensures critical messages are never delayed by a marketing
            blast.
          </p>
          <h2 style={headingStyles}>Rate Limiting & Provider Protection</h2>
          <p>
            <strong>Problem:</strong> Third‑party providers enforce strict
            limits (Twilio: 100 SMS/sec, SendGrid: 50‑10K emails/sec). Burst
            traffic would overload them and cause hard failures.
          </p>
          <p>
            <strong>Solution: Token Bucket</strong> algorithm in Redis (Lua
            script for atomicity). Each channel consumer checks the bucket
            before calling the provider. If tokens are exhausted, it slows down
            or pushes the message back to Kafka, creating natural back‑pressure.
          </p>
          <p>
            <strong>Why:</strong> The system buffers millions of messages in
            Kafka gracefully, never overwhelming providers. Critical OTPs bypass
            the bucket entirely. For email, we also implement a fallback
            provider (SendGrid → Amazon SES) with a circuit breaker.
          </p>
          <h2 style={headingStyles}>
            Exactly‑Once to the User — Idempotent Consumers
          </h2>
          <p>
            <strong>Why:</strong> Kafka can redeliver messages (at‑least‑once),
            and the outbox publisher may send duplicates during fail‑over.
            Without protection, a user might receive the same email multiple
            times.
          </p>
          <p>
            <strong>How:</strong> Every consumer checks delivery_status for the
            notification_id + channel combination before calling the provider.
            If a delivery attempt already exists, it skips processing. This
            turns at‑least‑once messaging into effective exactly‑once for the
            end‑user.
          </p>
          <h2 style={headingStyles}>Template Versioning & Caching</h2>
          <p>
            <strong>Why</strong>: Templates must be auditable, rollback‑able,
            and support A/B testing.
          </p>
          <p>
            <strong>Design</strong>: Templates are immutable — an update creates
            a new version. The primary key is (template_id, version). The
            Notification Service fetches the active version (or a specific
            version if requested).
          </p>
          <p>
            <strong>Caching</strong>: Redis caches
            template:&#123;id&#125;:&#123;version&#125; (1‑hour TTL) — 95% hit
            rate, avoiding DB lookups for every notification.
          </p>
          <h2 style={headingStyles}>User Preferences with Caching</h2>
          <p>
            <strong>Why</strong>: We must respect opt‑outs (channels,
            notification types, do‑not‑disturb) to comply with regulations
            (GDPR, CAN‑SPAM).
          </p>
          <p>
            <strong>How</strong>: Preferences are stored in a dedicated DB and
            cached in Redis (user_pref:&#123;userId&#125;, 24‑hour TTL). The
            Notification Service checks the cache before creating a
            notification; if preferences block a channel, that channel is simply
            skipped. Preference changes are published to a Kafka topic to
            invalidate caches across instances.
          </p>
          <h2 style={headingStyles}>Multi‑Channel Routing & Failover</h2>
          <p>
            Each consumer group is specialised (EmailConsumer, SmsConsumer,
            PushConsumer). They call provider‑specific APIs, handle
            provider‑specific errors, and update <code>delivery_status</code>.
          </p>
          <p>
            <strong>Failover</strong>: If a primary provider returns rate‑limits
            or transient errors above a threshold, a circuit breaker switches to
            a secondary provider for that channel.
          </p>
          <h2 style={headingStyles}>Simplified Data Model (Core Tables)</h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Table</th>
                <th style={tableCellStyles}>Key columns</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>notifications</strong>
                </td>
                <td style={tableCellStyles}>
                  <code>notification_id</code> (PK), <code>user_id</code>,{" "}
                  <code>template_id</code>, <code>channel</code>,{" "}
                  <code>payload</code> (JSON), <code>status</code>{" "}
                  (PENDING&rarr;SENT&rarr;DELIVERED/FAILED),{" "}
                  <code>priority</code>, <code>scheduled_at</code>
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>notifications_outbox</strong>
                </td>
                <td style={tableCellStyles}>
                  <code>outbox_id</code>, <code>notification_id</code>,{" "}
                  <code>event_type</code>, <code>payload</code>,{" "}
                  <code>published</code> (bool) &rarr; polled by CDC
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>delivery_status</strong>
                </td>
                <td style={tableCellStyles}>
                  <code>delivery_id</code>, <code>notification_id</code>,{" "}
                  <code>channel</code>, <code>provider</code>,{" "}
                  <code>provider_message_id</code>, <code>status</code>,{" "}
                  <code>retry_count</code>
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>templates</strong>
                </td>
                <td style={tableCellStyles}>
                  (<code>template_id</code>, <code>version</code>) PK,{" "}
                  <code>subject</code>, <code>body</code>,{" "}
                  <code>variables</code>, <code>is_active</code>
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>user_preferences</strong>
                </td>
                <td style={tableCellStyles}>
                  (<code>client_id</code>, <code>external_user_id</code>) PK,{" "}
                  <code>channels</code> (JSON), <code>types</code> (JSON),{" "}
                  <code>do_not_disturb</code>
                </td>
              </tr>
            </tbody>
          </table>
          <h2 style={headingStyles}>Scaling & Resilience at a Glance</h2>
          <ul>
            <li>
              <strong>Sharding:</strong> <code>notifications</code> partitioned
              by <code>created_at</code> (monthly), old partitions archived.
            </li>
            <li>
              <strong>Kafka:</strong> 100+ partitions per topic &rarr; parallel
              consumers scale linearly.
            </li>
            <li>
              <strong>Auto‑scaling:</strong> Consumers scale out based on Kafka
              lag (e.g., &gt;1k messages triggers new pods).
            </li>
            <li>
              <strong>Webhook handling:</strong> Async, batched DB updates,
              returning 200 OK immediately to providers.
            </li>
            <li>
              <strong>Analytics:</strong> Real‑time counters in Redis; hourly
              batch aggregation into a time‑series DB for dashboards.
            </li>
          </ul>
          <h2 style={headingStyles}>
            Recommended Improvements (Beyond the Baseline)
          </h2>
          <ul>
            <li>
              <strong>Idempotency Key in API:</strong> The client sends an{" "}
              <code>idempotency_key</code> with the send request. The API checks
              Redis to prevent duplicate submissions (e.g., network retries).
              This gives end‑to‑end exactly‑once from client &rarr; user.
            </li>
            <li>
              <strong>Scheduled Delivery Mechanism:</strong>{" "}
              <code>scheduled_at</code> works well; we can implement a delayed
              queue using Kafka’s timestamp or a dedicated scheduler that polls
              notifications{" "}
              <code>WHERE scheduled_at &lt;= now() AND status='SCHEDULED'</code>{" "}
              and inserts into the outbox. Simpler: use a lightweight job
              scheduler (Quartz) that periodically moves eligible scheduled
              notifications to the outbox.
            </li>
            <li>
              <strong>Dedicated OTP Fast‑Path:</strong> OTPs bypass the entire
              outbox/Kafka pipeline. A micro‑service writes to Redis (OTP code)
              and directly calls the SMS provider with a minimal latency
              (&lt;1s). Only the delivery log is written asynchronously.
            </li>
            <li>
              <strong>Circuit Breaker Library:</strong> Standardise with a
              well‑tested library (Resilience4J) for provider failover, with
              configurable thresholds and half‑open retries.
            </li>
            <li>
              <strong>Monitoring &amp; Alerting:</strong> Prometheus metrics on
              outbox lag, Kafka consumer lag, rate‑limit hit ratio, and
              per‑provider delivery success rate. Alert if outbox unpublished
              rows exceed a threshold (publisher stuck).
            </li>
            <li>
              <strong>Dead Letter Queue UI:</strong> A simple dashboard to
              inspect, edit payloads, and re‑enqueue messages from the DLQ,
              reducing operational toil.
            </li>
          </ul>
          <h2 style={headingStyles}>Conclusion</h2>
          <p>
            The design achieves the massive scale, high availability, and
            delivery guarantees required, using proven patterns:{" "}
            <strong>Transactional Outbox</strong> for zero‑loss,{" "}
            <strong>Prioritised Kafka Topics</strong> for resource isolation,{" "}
            <strong>Token Bucket</strong> rate limiting, and{" "}
            <strong>Idempotent Consumers</strong> for exactly‑once user
            experience. It is simple to reason about, easy to operate, and will
            serve as the backbone for all transactional and marketing
            communications.
          </p>
        </>
      );
    },
  },
  "ride-sharing": {
    overview:
      "A global ride‑hailing platform with millions of users and hundreds of thousands of concurrent trips.",
    functional: [
      "Estimate fares based on pickup/drop and vehicle type",
      "Match riders to nearby drivers in real time with strong consistency (no double assignments)",
      "Provide live location tracking (driver & rider) with sub‑second latency",
      "Support different vehicle categories, surge pricing, payments, and post‑trip ratings",
    ],
    nfr: [
      {
        k: "Scale",
        v: "Millions of users and drivers globally. Hundreds of thousands of concurrent rides at peak hours",
      },
      {
        k: "CAP",
        v: "Availability >> consistency (user) BUT consistency >> availability (driver assignment) - prevent double assignment. Prevent any driver from being assigned multiple rides simultaneously (strong consistency)",
      },
      {
        k: "Latency",
        v: "<1 sec: driver should get assigned to a particular ride request, real-time location updates every 3-5 seconds",
      },
    ],
    note: () => {
      return (
        <>
          <h2 style={headingStyles}>
            Driver Matching & Locking – Database‑Native, Not Zookeeper
          </h2>
          <p>
            <strong>Original proposal</strong>: Use Zookeeper ephemeral
            sequential nodes to lock a driver and prevent double assignment.
            While Zookeeper provides strong consistency, it introduces:
          </p>
          <ul>
            <li>A separate cluster to deploy, monitor, and tune.</li>
            <li>Complex client session handling and failure semantics.</li>
            <li>
              An additional network hop and serialisation overhead per
              assignment.
            </li>
          </ul>
          <p>
            <strong>Improvement</strong>: The Driver Assignment Engine is a
            single‑writer service per shard that directly acquires a row‑level
            lock on the driver record in PostgreSQL.
          </p>
          <pre>
            <code>
              BEGIN; SELECT * FROM drivers WHERE driver_id = $1 FOR UPDATE; --
              check status == 'AVAILABLE' UPDATE drivers SET status = 'BUSY',
              current_request = $2 WHERE driver_id = $1; COMMIT;
            </code>
          </pre>
          <ul>
            <li>
              The lock is held only for the duration of the transaction
              (milliseconds).
            </li>
            <li>
              No external lock manager is needed; the database already
              guarantees atomicity and isolation.
            </li>
            <li>
              To handle concurrent requests for the same driver, the second
              transaction simply waits on the lock – no custom “sequence number”
              logic required.
            </li>
            <li>
              The driver table is sharded by <code>driver_id</code> hash, so
              lock contention is naturally distributed across shards.
            </li>
            <li>
              This approach is simpler, operationally lighter, and still
              delivers the required strong consistency.
            </li>
          </ul>
          <p>
            <strong>Why not just Redis locks?</strong> Redis SETNX with TTL
            could work, but requires careful TTL management, does not offer the
            same transactional context, and still demands extra logic for
            cleanup. Using the database simplifies the entire stack.
          </p>
          <h2 style={headingStyles}>
            Real‑Time Location Updates – Unified WebSocket Gateway
          </h2>
          <p>
            <strong>Original design:</strong> Separate “Location Update Service”
            and “API Gateway” with WebSocket endpoints.
          </p>
          <p>
            <strong>Improvement</strong>: A single Location Stream Gateway
            handles all persistent WebSocket connections for both drivers and
            riders.
          </p>
          <ul>
            <li>
              It ingests driver pings (every 3 s) directly via binary WebSocket
              frames (Protobuf).
            </li>
            <li>It subscribes to Redis Pub/Sub for location propagation.</li>
            <li>
              Rider connections receive driver location updates with &lt;100 ms
              latency, avoiding push‑notification delays.
            </li>
            <li>
              This unification reduces the number of services, simplifies
              connection management, and lowers infrastructure costs.
            </li>
          </ul>
          <h2 style={headingStyles}>
            Geospatial Indexing – Redis + S2 Geometry
          </h2>
          <p>
            <strong>Original approach</strong>: Redis GEOADD/GEORADIUS with
            geohash encoding. Works well, but has limitations near poles and at
            the antimeridian.
          </p>
          <p>
            <strong>Improvement</strong>: We use Google S2 geometry library for
            accurate cell covering and distance calculations. Redis remains the
            caching layer, but we store S2 cell IDs instead of raw coordinates.
          </p>
          <ul>
            <li>
              Driver location updates compute the driver’s S2 cell (level 15,
              ~300 m accuracy).
            </li>
            <li>
              Candidate drivers are retrieved by querying Redis sets keyed by S2
              cell IDs that cover the rider’s search radius.
            </li>
            <li>
              This eliminates geohash precision issues and is far more efficient
              at planetary scale.
            </li>
          </ul>
          <p>
            PostGIS remains the persistent store for historical trip routes and
            analytics.
          </p>
          <h2 style={headingStyles}>
            Surge Pricing – Smoothed, Capped, and Fair
          </h2>
          <p>
            Surge is calculated every 60 seconds per geohash (using S2 cells,
            ~5 km²). To prevent user‑hostile jumps, we apply an exponential
            moving average:
          </p>
          <p>
            Max multiplier is capped at 3.0×, and riders must explicitly accept
            the surge before requesting. The surge multiplier is cached in Redis
            with a 120‑second TTL and updated continuously.
          </p>
          <h2 style={headingStyles}>Event Streaming & CQRS</h2>
          <p>
            Kafka is used to decouple critical write paths from asynchronous
            consumers:
          </p>
          <ul>
            <li>
              Trip events (<code>ride.requested</code>,{" "}
              <code>ride.matched</code>, <code>trip.completed</code>) are
              consumed by:
            </li>
            <ul>
              <li>Payment processor (idempotently charges the rider)</li>
              <li>Rating service (stores anonymous feedback)</li>
              <li>
                Analytics pipeline (real‑time dashboards, fraud detection)
              </li>
              <li>Notification dispatcher (push messages and emails)</li>
            </ul>
            <li>
              This ensures the core ride flow remains fast and resilient, even
              if downstream services fail.
            </li>
          </ul>
          <h2 style={headingStyles}>Core API & Data Flow (Simplified)</h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Endpoint</th>
                <th style={tableCellStyles}>Method</th>
                <th style={tableCellStyles}>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <code>/v1/fare/estimate</code>
                </td>
                <td style={tableCellStyles}>
                  <strong>POST</strong>
                </td>
                <td style={tableCellStyles}>
                  Returns fare estimates for all vehicle types, surge included.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <code>/v1/ride/request</code>
                </td>
                <td style={tableCellStyles}>
                  <strong>POST</strong>
                </td>
                <td style={tableCellStyles}>
                  Creates a ride request; triggers driver matching.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <code>/v1/ride/&lcub;rideId&rcub;/cancel</code>
                </td>
                <td style={tableCellStyles}>
                  <strong>POST</strong>
                </td>
                <td style={tableCellStyles}>
                  Cancels request (free within 2 min).
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <code>/v1/ride/&lcub;rideId&rcub;/rate</code>
                </td>
                <td style={tableCellStyles}>
                  <strong>POST</strong>
                </td>
                <td style={tableCellStyles}>Submits rider/driver rating.</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <code>/v1/driver/location</code>
                </td>
                <td style={tableCellStyles}>
                  <strong>WS</strong>
                </td>
                <td style={tableCellStyles}>Driver sends location pings.</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <code>/v1/trip/&lcub;tripId&rcub;/track</code>
                </td>
                <td style={tableCellStyles}>
                  <strong>WS</strong>
                </td>
                <td style={tableCellStyles}>
                  Rider subscribes to driver location.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <code>/v1/ride/&lcub;rideId&rcub;/start</code>
                </td>
                <td style={tableCellStyles}>
                  <strong>POST</strong>
                </td>
                <td style={tableCellStyles}>Driver starts the trip.</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <code>/v1/ride/&lcub;rideId&rcub;/complete</code>
                </td>
                <td style={tableCellStyles}>
                  <strong>POST</strong>
                </td>
                <td style={tableCellStyles}>
                  Driver ends the trip, triggers payment.
                </td>
              </tr>
            </tbody>
          </table>
          <h4 style={headingStyles}>Lifecycle of a ride (minimal steps):</h4>
          <ol>
            <li>
              <strong>Fare Estimate</strong> – Fare Service calls Maps API,
              applies base rates, checks surge from Redis, returns breakdown
              with <code>request_id</code>.
            </li>
            <li>
              <strong>Request</strong> – Ride Service validates fare estimate
              (Redis cache) and payment method, then publishes{" "}
              <code>ride.requested</code> to Kafka.
            </li>
            <li>
              <strong>Matching</strong> – Driver Assignment Engine consumes the
              event, performs S2‑based proximity search in Redis, and locks the
              best available driver via its own database transaction.
            </li>
            <li>
              <strong>Accept/Decline</strong> – Driver receives a push
              notification (with 30‑s timeout). On accept, a trip record is
              created and the rider is notified.
            </li>
            <li>
              <strong>Live Tracking</strong> – Both parties connect to the
              Location Stream Gateway; driver location is broadcast to the rider
              via Redis Pub/Sub.
            </li>
            <li>
              <strong>Trip Start/End</strong> – Driver marks start/end; final
              fare is computed from actual route. Payment is captured
              synchronously via Stripe.
            </li>
            <li>
              <strong>Rating</strong> – Both sides rate each other; averages are
              updated asynchronously.
            </li>
          </ol>
          <h2 style={headingStyles}>Scalability & Performance Highlights</h2>
          <ul>
            <li>Driver matching &lt; 1 second (including lock acquisition).</li>
            <li>
              Location updates handled at 100K+ messages/sec through the unified
              Gateway.
            </li>
            <li>
              Redis cluster sharded by region, with TTL‑based eviction (driver
              locations 60 s, fare estimates 300 s).
            </li>
            <li>
              PostgreSQL sharded by driver ID hash for drivers and by geohash
              for trips; PostGIS GiST indexes for spatial queries.
            </li>
            <li>
              WebSocket connections are load‑balanced with sticky sessions; each
              gateway instance handles 10K concurrent connections.
            </li>
            <li>
              Notification fallback to SMS only for critical events (driver
              assigned, payment failure) to control cost.
            </li>
          </ul>
        </>
      );
    },
  },
  "social-platform": {
    overview:
      "A global social platform that must support 500M daily active users, 100M posts/day, 10TB media uploads daily, and a read‑heavy interaction pattern (100:1 reads/writes). This document presents a simplified, production‑ready architecture, explains why each core decision was made, and suggests pragmatic improvements to reduce complexity while meeting our latency (p95 <500ms feed, <200ms interactions) and availability (99.99%) targets.",
    functional: [
      "Estimate fares based on pickup/drop and vehicle type",
      "Match riders to nearby drivers in real time with strong consistency (no double assignments)",
      "Provide live location tracking (driver & rider) with sub‑second latency",
      "Support different vehicle categories, surge pricing, payments, and post‑trip ratings",
    ],
    nfr: [
      {
        k: "Scale",
        v: "500M DAU, 100M posts/day (1.2K/s avg), 115K feed requests/sec.",
      },
      {
        k: "CAP",
        v: "Availability > consistency (AP model), eventual consistency acceptable, data durability via object storage, 99.99% uptime",
      },
      {
        k: "Performance",
        v: "Feed load <500ms, like/comment <200ms, media upload acknowledged immediately.",
      },
    ],
    note: () => {
      return (
        <>
          <h2 style={headingStyles}>
            Feed Generation: Hybrid Fanout (Push + Pull)
          </h2>
          <ul>
            <li>
              <strong>Normal users (&lt;5K followers):</strong> Fanout on write.
              Social media is read‑heavy (100:1). Pre‑computing feeds in Redis
              gives instant load (&lt;10ms) and keeps latency predictable. The
              cost is writing a post to ~500 follower feeds – acceptable for
              most users.
            </li>
            <li>
              <strong>Celebrities (&gt;5K followers):</strong> Pull on read.
              Fanout to millions would overwhelm the system (1 post &rarr; 10M
              writes). Instead, celebrity posts are fetched when followers load
              their feed. Combining pushed (normal) + pulled (celebrity) posts
              keeps feed latency around 100ms.
            </li>
            <li>
              <strong>Medium users (1K–5K):</strong> Hybrid, push to active
              followers only.
            </li>
          </ul>
          <p>
            <strong>Trade‑off:</strong> Write amplification vs. instant feed
            loads – the hybrid model gives us the best of both worlds at scale.
          </p>
          <h2 style={headingStyles}>Data Store Choices – Simplicity First</h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Entity</th>
                <th style={tableCellStyles}>Store</th>
                <th style={tableCellStyles}>Reason</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Users, Followers, Comments</strong>
                </td>
                <td style={tableCellStyles}>
                  PostgreSQL (with read replicas, possible sharding)
                </td>
                <td style={tableCellStyles}>
                  ACID for user identity, graph edges, relational querying.
                  Sharding by <code>user_id</code> handles scale.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Posts &amp; Likes</strong>
                </td>
                <td style={tableCellStyles}>
                  Start with PostgreSQL, target Cassandra if write‑heavy
                </td>
                <td style={tableCellStyles}>
                  Initially, a sharded PostgreSQL with partitioning by{" "}
                  <code>user_id</code> can handle 1.2K writes/s. Moving to
                  Cassandra later provides linear write scalability without
                  re‑architecting logic.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Feeds, Counters, Idempotency</strong>
                </td>
                <td style={tableCellStyles}>Redis</td>
                <td style={tableCellStyles}>
                  In‑memory data structures (Lists, Sets, Strings) give
                  sub‑millisecond reads/writes. Feed lists are ephemeral; a loss
                  is recoverable from DB.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Media</strong>
                </td>
                <td style={tableCellStyles}>S3 + CDN (CloudFront)</td>
                <td style={tableCellStyles}>
                  Durable (11 9’s), cheap, CDN delivers &lt;50ms globally.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Search</strong>
                </td>
                <td style={tableCellStyles}>Elasticsearch</td>
                <td style={tableCellStyles}>
                  Full‑text search with fuzzy matching, autocomplete, and
                  time‑based boosting – impossible to replicate efficiently in
                  SQL.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Async Events</strong>
                </td>
                <td style={tableCellStyles}>Kafka</td>
                <td style={tableCellStyles}>
                  Decouples posting, fanout, notifications, indexing. Essential
                  for handling spikes without backpressure.
                </td>
              </tr>
            </tbody>
          </table>
          <p>
            <strong>Improvement:</strong> We propose starting with PostgreSQL as
            the single relational store for users, posts, likes, and followers,
            using partitioning and read replicas. This reduces operational
            complexity dramatically. Only if load tests prove write saturation
            will we introduce Cassandra. This gives us a faster path to market
            and easier hiring.
          </p>
          <h2 style={headingStyles}>
            Media Upload – Async with Presigned URLs
          </h2>
          <p>
            Client uploads directly to S3 using a presigned URL (valid 15 min).
            Post creation returns immediately (202 Accepted). Background Lambda
            functions transcode/resize media. Why? Synchronous processing would
            block the API for minutes; async respects the user’s time and keeps
            the API responsive.
          </p>
          <h2 style={headingStyles}>
            CAP Theorem: Availability &gt; Consistency
          </h2>
          <p>
            We choose <strong>AP</strong> (Availability & Partition tolerance)
            over strong consistency. Like counts may lag by a few seconds, feed
            ordering may be slightly stale – that’s acceptable for social media.
            Critical user data (passwords, emails) remain strongly consistent in
            PostgreSQL.
          </p>
          <h2 style={headingStyles}>Simplified API Design (excerpt)</h2>
          <ul>
            <li>
              <code>POST /register</code>, <code>POST /login</code> &rarr; JWT
              (7d expiry)
            </li>
            <li>
              <code>POST /posts</code> &rarr; accepts{" "}
              <code>&#123;content, media_urls, visibility, mentions&#125;</code>
              , returns <code>post_id</code> immediately.
            </li>
            <li>
              <code>GET /feed?limit=20</code> &rarr; merges pushed + pulled
              posts, enriches with user info &amp; engagement counts, &lt;110ms
              typical.
            </li>
            <li>
              <code>POST /posts/&#123;id&#125;/like</code> &rarr; idempotent
              (Redis <code>SETNX</code> + DB uniqueness), toggles like/unlike.
            </li>
            <li>
              <code>DELETE /users/&#123;id&#125;/unfollow</code> &rarr; cleans
              up feed cache.
            </li>
          </ul>
          <h2 style={headingStyles}>Proposed Improvements & Simplifications</h2>
          <ol>
            <li>
              <strong>Unify social graph as “follow” only:</strong> The current
              design mixes followers and bidirectional friend requests. Unless
              the product explicitly requires Facebook‑style friendships,
              simplify to unidirectional follow (like Twitter/Instagram). This
              removes the status field, reduces state machine complexity, and
              still supports bidirectional connections by checking mutual
              follows.
            </li>
            <li>
              <strong>Start monolithic DB, evolve later:</strong> Use a single
              PostgreSQL cluster (sharded by <code>user_id</code>) for all
              transactional data. It can easily absorb 1.2K post writes/sec and
              &gt;100K reads/sec with read replicas. This avoids managing
              multiple database types (Cassandra + PostgreSQL) and drastically
              reduces operational overhead. Introduce Cassandra only if write
              patterns exceed what PostgreSQL can comfortably handle.
            </li>
            <li>
              <strong>Feed soft‑deletion cleanup:</strong> When a post is
              soft‑deleted, we need to purge its ID from Redis feeds. Lazy
              filtering on feed load (skip <code>is_deleted=true</code>) + a
              background job that scans feeds and removes deleted IDs every few
              hours keeps feeds clean without write amplification.
            </li>
            <li>
              <strong>Observability from Day 1:</strong> Instrument all services
              with distributed tracing (e.g., Jaeger), structured logging, and
              metrics (Prometheus). This is non‑negotiable for debugging at 500M
              DAU and is often overlooked in early designs.
            </li>
            <li>
              <strong>Security hardening:</strong> Encrypt sensitive fields
              (email, phone) at rest using application‑level encryption. Use
              rate limiting (1K req/min/user) and CAPTCHA for suspicious
              actions. Implement a content moderation pipeline (AI + human
              review) to block policy violations early.
            </li>
            <li>
              <strong>Celebrity post rate limiting:</strong> Add a check: users
              with &gt;1M followers can post at most 10 times/hour to prevent
              notification storms and system overload.
            </li>
            <li>
              <strong>Managed services preference:</strong> Use Amazon
              ElastiCache (Redis), MSK (Kafka), OpenSearch (Elasticsearch) to
              reduce operational toil. The CTO will appreciate lower maintenance
              cost.
            </li>
          </ol>
          <h2 style={headingStyles}>Scaling & Performance Snapshot</h2>
          <ul>
            <li>
              <strong>Feed load p95:</strong> 110ms (well under 500ms target)
              &ndash; Redis <code>LRANGE</code> (10ms) + batch Post fetch (50ms)
              + user cache (30ms) + engagement <code>MGET</code> (20ms).
            </li>
            <li>
              <strong>Like idempotency:</strong> Redis <code>SETNX</code> +
              Cassandra/Postgres composite key ensures no duplicates even under
              race conditions.
            </li>
            <li>
              <strong>CDN cache hit rate:</strong> 95% for images/videos,
              reducing S3 read costs by 95%.
            </li>
            <li>
              <strong>Denormalization:</strong> Like &amp; comment counts stored
              in post record, updated by background job every 5 minutes &ndash;
              eliminates expensive <code>COUNT(*)</code> queries.
            </li>
          </ul>
          <h2 style={headingStyles}>Risks & Mitigations</h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Risk</th>
                <th style={tableCellStyles}>Mitigation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Hot partitions (celebrities)</strong>
                </td>
                <td style={tableCellStyles}>
                  Pull model + separate celebrity post cache in Redis, high TTL,
                  shared across all followers.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Redis feed loss</strong>
                </td>
                <td style={tableCellStyles}>
                  Feeds are rebuildable from Post DB; accept eventual loss as
                  they are ephemeral.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Write amplification during fanout</strong>
                </td>
                <td style={tableCellStyles}>
                  Use async Kafka consumers; set fanout worker pool limits to
                  prevent overload; switch to pull for users &gt;5K followers.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Complexity of multiple data stores</strong>
                </td>
                <td style={tableCellStyles}>
                  Proposed simplification to single relational DB initially;
                  adopt Cassandra only after proven need.
                </td>
              </tr>
            </tbody>
          </table>
          <h3 style={headingStyles}>Conclusion</h3>
          <p>
            This design meets the extreme scale and latency requirements with a
            proven, simplified architecture. By starting with fewer technologies
            and introducing complexity only when justified, we reduce
            development time, operational risk, and hiring challenges. The
            hybrid feed model, async media processing, and AP trade‑offs are
            intentional choices that align with social media’s read‑heavy,
            availability‑first nature.
          </p>
        </>
      );
    },
  },
  lms: {
    overview:
      "Resilient architecture for a global learning management system handling millions of students, 100K+ courses, and petabytes of video content. The design prioritises availability for video streaming, consistency for payments, and developer velocity through asynchronous, event‑driven flows. Key decisions are explained with trade‑offs, and a set of practical improvements to the initial proposal is included.",
    functional: [
      "User roles (student/instructor/admin) with verified instructor onboarding and Stripe Connect payouts.",
      "Course creation with videos (≤5 GB), quizzes, assignments, resources.",
      "Auto‑graded quizzes & manual assignments, pass/fail status.",
      "Reviews & ratings with helpful votes.",
    ],
    nfr: [
      {
        k: "Scale",
        v: "100K+ courses, millions of enrolments, billions of video segments, millions of daily video requests.",
      },
      {
        k: "Performance",
        v: "<2 sec video startup, <200 ms API p95, adaptive bitrate 1080p.",
      },
      {
        k: "Reliability",
        v: "99.9% uptime; payment consistency (no double charges); 11 9’s video durability.",
      },
    ],
    note: () => {
      return (
        <>
          <h5 style={headingStyles}>Why this approach:</h5>
          <ul>
            <li>
              <strong>Separation of concerns:</strong> services own their data
              and logic, making it easier to scale and evolve.
            </li>
            <li>
              <strong>Async messaging:</strong> decouples video processing,
              progress ingestion, and stats updates from user‑facing requests,
              preventing bottlenecks.
            </li>
            <li>
              <strong>CDN‑first video delivery:</strong> CloudFront provides
              &lt;2 s global start‑up and 95%+ cache hit rate, drastically
              reducing origin load and cost.
            </li>
          </ul>
          <h3 style={headingStyles}>Video Upload & Transcoding</h3>
          <p>
            <strong>Decision:</strong> Asynchronous pipeline via S3 events →
            Lambda → Kafka → Worker Pool.
          </p>
          <p>
            <strong>Why?</strong>
          </p>
          <ul>
            <li>
              <strong>2 GB video uploads:</strong> cannot be processed
              synchronously without unacceptable latency.
            </li>
            <li>
              <strong>Spot instances:</strong> cut transcoding cost by ~70%.
            </li>
            <li>
              <strong>Instructor:</strong> receives immediate upload
              confirmation; processing status is communicated later.
            </li>
          </ul>
          <p>
            <strong>Improvement:</strong>
          </p>
          <p>
            Add <strong>S3 Transfer Acceleration</strong> for faster uploads
            from distant regions, and provide a resumable upload client to
            handle large files over unreliable connections.
          </p>
          <h3 style={headingStyles}>Video Streaming (&lt;2 sec start‑up)</h3>
          <p>
            <strong>Decision</strong>: HLS adaptive bitrate with 4 renditions
            (1080p–360p), 6‑second segments, delivered via CloudFront signed
            URLs.
          </p>
          <p>
            <strong>Why?</strong>
          </p>
          <ul>
            <li>
              <strong>HLS:</strong> is universally supported, and short segments
              enable fast start‑up and adaptive switching.
            </li>
            <li>
              <strong>CloudFront:</strong>’s 200+ edge locations ensure low
              latency globally.
            </li>
            <li>
              <strong>Signed URLs:</strong> prevent unauthorised sharing without
              extra server load.
            </li>
          </ul>
          <p>
            <strong>Improvement</strong>
          </p>
          <p>
            Use preload hints and the first segment as an init fragment to
            further reduce time‑to‑first‑frame. Implement a just‑in‑time
            packager if per‑user watermarks are required later.
          </p>
          <h3 style={headingStyles}>Progress Tracking at Scale</h3>
          <p>
            <strong>Decision</strong>: Client batches 3 heartbeat events every
            30 s → Kafka (100 partitions) → consumer upsert into sharded
            Progress DB.
          </p>
          <p>
            <strong>Why?</strong>
          </p>
          <ul>
            <li>
              <strong>Batched writing:</strong> reduces API calls 3× and avoids
              overwhelming the server.
            </li>
            <li>
              <strong>Asynchronous Kafka pipeline:</strong> decouples video
              playback from progress writes.
            </li>
            <li>
              <strong>Two position fields:</strong> last_position_sec (resume
              point) and max_position_sec (furthest watched, never decreases on
              rewind) ensure correct completion logic (&ge;95% watched).
            </li>
            <li>
              <strong>Sharding by user_id:</strong> keeps a learner’s entire
              progress on one shard for fast queries.
            </li>
          </ul>
          <p>
            <strong>Improvement:</strong>
          </p>
          <p>
            Add a lightweight local cache in the client so progress can be shown
            immediately, and consider a Redis write‑behind cache for extremely
            hot users to reduce DB write pressure.
          </p>
          <h3 style={headingStyles}>Payment Consistency & Idempotency</h3>
          <p>
            <strong>Decision</strong>: Client‑generated enrollment_request_id as
            idempotency key, dual protection (Stripe + DB unique constraint +
            consumer check).
          </p>
          <p>
            <strong>Why</strong>?
          </p>
          <ul>
            <li>
              <strong>Stripe deduplication:</strong> Stripe deduplicates
              payments automatically using the key.
            </li>
            <li>
              <strong>The enrolment consumer:</strong> checks SELECT COUNT(*) …
              before inserting, and the UNIQUE(user_id, course_id) constraint
              acts as a final guard.
            </li>
            <li>
              <strong>A polling backup:</strong> (every 5 min) catches webhooks
              lost by network issues.
            </li>
          </ul>
          <p>Improvement</p>:
          <p>
            Implement <strong>idempotency at the API gateway</strong> (e.g.,
            store recent request IDs in Redis) to reject duplicate POSTs before
            they reach services.
          </p>
          <h3 style={headingStyles}>Search & Course Listing Performance</h3>
          <p>
            <strong>Decision:</strong> Elasticsearch for full‑text search,
            denormalized <code>course_stats</code> table updated asynchronously
            via Kafka.
          </p>
          <p>
            <strong>Why</strong>:
          </p>
          <ul>
            <li>
              <strong>Elasticsearch:</strong> handles complex filters, full‑text
              search, and autocomplete in &lt;100 ms.
            </li>
            <li>
              <strong>Denormalized stats table:</strong> avoids expensive COUNT,
              AVG queries on every page load.
            </li>
          </ul>
          <p>
            <strong>Improvement:</strong>{" "}
          </p>
          <p>
            Cache top‑level course listings in Redis with a short TTL (e.g.,
            5 min) and invalidate via Kafka events to serve the most popular
            queries from memory.
          </p>
          <h3 style={headingStyles}>Database Topology</h3>
          <p>
            <strong> Decision</strong>: Read replicas for heavy read traffic;
            shard Progress & Payments by user_id and time respectively.
          </p>
          <p>
            <strong>Why?</strong>:
          </p>
          <ul>
            <li>
              <strong>Read replicas:</strong> allow scaling the most frequent
              read‑heavy endpoints (course details, listing) independently.
            </li>
            <li>
              <strong>Sharding Progress by user_id:</strong> ensures a user’s
              entire progress sits on one shard, making joins unnecessary.
            </li>
            <li>
              <strong>Time‑based sharding for Payments:</strong> helps archive
              older data and keeps hot partitions small.
            </li>
          </ul>
          <div>
            <strong>Improvement:</strong>
            Introduce connection pooling (PgBouncer) to manage replica
            connections efficiently and consider Vitess for transparent sharding
            if multi‑region writes become necessary.
          </div>
          <h3 style={headingStyles}>Enrolling in a Paid Course</h3>
          <ol>
            <li>
              <strong>Client call:</strong> Client calls POST
              /courses/&#123;id&#125;/enroll with enrollmentRequestId.
            </li>
            <li>
              <strong>Payment intent:</strong> Payment service creates Stripe
              PaymentIntent (idempotent).
            </li>
            <li>
              <strong>Payment confirmation:</strong> Client confirms payment via
              Stripe.js; Stripe sends payment_intent.succeeded webhook.
            </li>
            <li>
              <strong>Kafka event:</strong> Payment service updates payment
              status &rarr; publishes payment.completed to Kafka.
            </li>
            <li>
              <strong>Consumer verification:</strong> Consumer verifies
              enrolment does not exist &rarr; inserts enrolment, updates course
              counter, sends welcome email (async).
            </li>
          </ol>
          <h3 style={headingStyles}>Watching a Video</h3>
          <ol>
            <li>
              <strong>Video URL Request:</strong> Player calls{" "}
              <code>
                GET /courses/&#123;id&#125;/lessons/&#123;id&#125;/video
              </code>
              .
            </li>
            <li>
              <strong>Enrolment Verification:</strong> Service checks enrolment
              &rarr; returns CloudFront signed URL (24h).
            </li>
            <li>
              <strong>HLS Playback:</strong> Player loads master.m3u8, selects
              rendition based on bandwidth, plays segments.
            </li>
            <li>
              <strong>Client Batching:</strong> Every 10 s, player records
              position; batches 3 events &rarr;{" "}
              <code>POST /progress/events</code>.
            </li>
            <li>
              <strong>Async Ingestion:</strong> Progress service publishes to
              Kafka &rarr; consumer upserts last_position_sec, max_position_sec.
            </li>
          </ol>
          <h3 style={headingStyles}>Instructor Upload</h3>
          <ol>
            <li>
              <strong>Upload URL Request:</strong> Instructor requests upload
              URL &rarr; Media service returns presigned S3 <code>PUT</code>{" "}
              URL.
            </li>
            <li>
              <strong>Direct S3 Upload:</strong> Client uploads directly to S3
              (chunked, resumable).
            </li>
            <li>
              <strong>S3 Event Trigger:</strong> S3 event triggers Lambda &rarr;
              publishes <code>video.uploaded</code> to Kafka.
            </li>
            <li>
              <strong>Transcoding Pipeline:</strong> Worker downloads,
              transcodes to 4 HLS renditions, generates thumbnails, uploads to
              CDN bucket.
            </li>
            <li>
              <strong>Status Update:</strong> Worker updates lesson status to{" "}
              <code>COMPLETED</code>; instructor notified.
            </li>
          </ol>
          <h2 style={headingStyles}>Scaling & Performance Strategy</h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Technique</th>
                <th style={tableCellStyles}>Goal</th>
                <th style={tableCellStyles}>Impact</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>CloudFront CDN + HLS</strong>
                </td>
                <td style={tableCellStyles}>
                  Global video delivery, &lt;2 s start‑up
                </td>
                <td style={tableCellStyles}>
                  95% cache hit, 95% egress cost reduction
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Kafka async processing</strong>
                </td>
                <td style={tableCellStyles}>
                  Decouple video upload, progress, stats
                </td>
                <td style={tableCellStyles}>
                  Handles millions of events/day, easy horizontal scaling
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Progress batch writing</strong>
                </td>
                <td style={tableCellStyles}>Reduce API calls</td>
                <td style={tableCellStyles}>
                  3× fewer requests, smoother DB load
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Read replicas</strong>
                </td>
                <td style={tableCellStyles}>Scale read‑heavy endpoints</td>
                <td style={tableCellStyles}>80% reads served from replicas</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>
                    Redis caching (course details, enrolment check, preferences)
                  </strong>
                </td>
                <td style={tableCellStyles}>Offload DB</td>
                <td style={tableCellStyles}>
                  90% cache hit, 10× DB load reduction
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Elasticsearch</strong>
                </td>
                <td style={tableCellStyles}>Fast search &amp; filtering</td>
                <td style={tableCellStyles}>Sub‑100 ms complex queries</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>DB sharding (Progress, Payments)</strong>
                </td>
                <td style={tableCellStyles}>Horizontal data scalability</td>
                <td style={tableCellStyles}>Scales to billions of records</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Denormalized course_stats</strong>
                </td>
                <td style={tableCellStyles}>Avoid live aggregations</td>
                <td style={tableCellStyles}>Instant listing pages</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>S3 lifecycle policies</strong>
                </td>
                <td style={tableCellStyles}>Cost control</td>
                <td style={tableCellStyles}>
                  Raw videos archived to Glacier after 90 days (80% savings)
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Consumer auto‑scaling (Kafka lag)</strong>
                </td>
                <td style={tableCellStyles}>Handle traffic spikes</td>
                <td style={tableCellStyles}>
                  Linearly scales throughput with lag
                </td>
              </tr>
            </tbody>
          </table>
          <h2 style={headingStyles}>Recommended Improvements</h2>
          <p>
            While the base design is solid, I recommend these enhancements for
            production readiness:
          </p>
          <ol>
            <li>
              <strong>Observability &amp; Alerting</strong>
              <ul>
                <li>
                  Add distributed tracing (e.g., OpenTelemetry) across all
                  services to debug latency bottlenecks.
                </li>
                <li>
                  Centralised logging (ELK/Loki) and metrics (Prometheus +
                  Grafana) with alerts on payment failures, Kafka lag, S3 upload
                  errors.
                </li>
              </ul>
            </li>
            <li>
              <strong>Resilience Patterns</strong>
              <ul>
                <li>
                  Circuit breakers for Stripe, S3, and external dependencies to
                  fail gracefully.
                </li>
                <li>
                  Dead letter queues for failed Kafka events with
                  manual/automated replay.
                </li>
              </ul>
            </li>
            <li>
              <strong>Security Hardening</strong>
              <ul>
                <li>
                  Instructor verification: require document upload + manual
                  review queue before granting publish rights.
                </li>
                <li>
                  Signed URLs for all protected media (already planned) – ensure
                  short expiry for sensitive content.
                </li>
                <li>
                  Add Web Application Firewall (AWS WAF) to protect against
                  common web exploits.
                </li>
              </ul>
            </li>
            <li>
              <strong>Content Moderation</strong>
              <ul>
                <li>
                  Integrate an automated profanity/image analysis step for
                  course thumbnails and reviews before they go live (e.g., AWS
                  Rekognition).
                </li>
              </ul>
            </li>
            <li>
              <strong>Multi‑Region Active‑Active</strong>
              <ul>
                <li>
                  For true 99.9% availability, replicate critical services (user
                  auth, payments) across regions using global database (e.g.,
                  CockroachDB or Aurora Global) or conflict‑free data
                  structures.
                </li>
                <li>
                  Route users via latency‑based DNS (Route 53) to the nearest
                  region.
                </li>
              </ul>
            </li>
            <li>
              <strong>API Evolution</strong>
              <ul>
                <li>
                  Version all APIs from day one (e.g., <code>/v1/...</code>) to
                  allow non‑breaking changes.
                </li>
                <li>
                  Consider GraphQL for frontend flexibility if multiple clients
                  (web, mobile) require different data shapes.
                </li>
              </ul>
            </li>
            <li>
              <strong>Cost Optimisation</strong>
              <ul>
                <li>
                  Use S3 Intelligent‑Tiering for unpredictable access patterns
                  in video assets.
                </li>
                <li>
                  Pre‑warm CloudFront cache for popular courses by triggering
                  dummy requests after publish.
                </li>
              </ul>
            </li>
            <li>
              <strong>User Experience</strong>
              <ul>
                <li>
                  Implement optimistic UI for enrolment (show “enrolled”
                  immediately while payment processes) with a fallback error
                  state.
                </li>
                <li>
                  Pre‑fetch first video segment when a student hovers over a
                  lesson to approach 0‑second perceived start time.
                </li>
              </ul>
            </li>
          </ol>
        </>
      );
    },
  },
  "collaborative-text-editor": {
    overview:
      "Enable millions of users to create, share, and collaboratively edit rich documents in real time, with offline support, version history, and auto‑save—while maintaining consistency and <300ms latency.",
    functional: [
      "Real-time co‑editing: 50–100 concurrent editors per document, seeing each other’s changes and cursor positions instantly",
      "Rich documents: up to 1M characters (Google Docs limit).",
      "Offline editing: automatic sync when connectivity returns, no data loss.",
      "Version history & rollback: automatic snapshots, ability to view/restore any previous version.",
      "Permissions: owner, view‑only, edit, comment.",
    ],
    nfr: [
      {
        k: "Scale",
        v: "millions of users, 50–100 concurrent editors per hot document, document size up to 1.02M characters",
      },
      {
        k: "Latency",
        v: "real-time updates propagated in under 300ms.",
      },
      {
        k: "CAP",
        v: "Strong eventual consistency; all clients converge to identical document state. High availability; system remains operational and editable during partial failures, with auto-save and offline sync ensuring no data loss",
      },
      {
        k: "Reliability",
        v: "Exactly-once order processing via idempotency keys. Payment integrity: no double charges, all refunds idempotent. Valid, atomic order state transitions.",
      },
      {
        k: " Scalability & Resilience",
        v: "All stateless services scale horizontally (Kubernetes HPA). Read replicas for DB, Redis cluster for cart/geo. Kafka decouples services; auto-scaling triggered at 70% load.",
      },
    ],
    note: () => {
      return (
        <>
          <h3 style={headingStyles}>
            Real‑time Collaboration: Operational Transformation (OT)
          </h3>
          <h2 style={headingStyles}>Why OT over CRDT?</h2>
          <ul>
            <li>
              Simple mental model for a centralized architecture: server is the
              single source of truth for operation ordering.
            </li>
            <li>
              Proven at scale (Google Docs, millions of concurrent users).
            </li>
            <li>
              Lower memory overhead – just the document text, no per‑character
              metadata or tombstones.
            </li>
            <li>
              CRDT would allow true peer‑to‑peer and offline‑first without
              server ordering, but its data structures are more complex and
              memory‑intensive.
            </li>
            <li>
              We can introduce CRDT later if offline‑first becomes a primary
              requirement.
            </li>
          </ul>
          <h2 style={headingStyles}>How OT works in our system:</h2>
          <ul>
            <li>Each edit arrives at the Document Editor Service.</li>
            <li>
              The service assigns a monotonically increasing server_version to
              every operation and persists it in the op‑log.
            </li>
            <li>
              When a concurrent operation arrives with an outdated
              client_version, the service transforms it against the operations
              that were applied in between (e.g., shift insert positions if
              characters were added/deleted earlier).
            </li>
            <li>
              The transformed operation is broadcast to all other clients; they
              apply it in the exact server‑assigned order.
            </li>
            <li>
              Result: all clients converge to identical text because they replay
              the same sequence of operations.
            </li>
          </ul>
          <p>
            This guarantees strong eventual consistency with fast convergence.
          </p>
          <h3 style={headingStyles}>
            {" "}
            WebSocket Gateway with Document Affinity
          </h3>
          <p>
            <strong>Improvement over typical sticky‑IP routing:</strong>
          </p>
          <p>
            We route WebSocket connections using the document ID present in the
            URL (<code>/v1/api/docs/&#123;docId&#123;/edit</code>). The load
            balancer hashes <code>docId</code> to a specific gateway instance.
          </p>
          <h3 style={headingStyles}>Why:</h3>
          <ul>
            <li>
              All editors of a document always connect to the same gateway
              instance (as long as it’s healthy).
            </li>
            <li>
              The gateway can maintain the full canonical state in memory (hot
              cache) and broadcast operations/cursors directly to all connected
              clients for that document without needing an external pub/sub
              (e.g., Redis Pub/Sub).
            </li>
            <li>Reduces cross‑instance chatter and latency.</li>
            <li>
              If the instance fails, clients reconnect to a new instance (hash
              ring) and a resynchronization is triggered; the document state is
              rebuilt from Redis/S3.
            </li>
          </ul>
          <p>
            <strong>Trade‑off:</strong> a single gateway instance becomes a
            hotspot for a hot document, but with 50–100 editors per doc and 10K
            connections per instance, this is well within limits.
          </p>
          <h3 style={headingStyles}>Canonical State Cache in Redis</h3>
          <h3 style={headingStyles}>
            Why a dedicated cache instead of always replaying the op‑log?
          </h3>
          <ul>
            <li>
              When a document is loaded, replaying thousands of operations from
              the op‑log would take seconds.
            </li>
            <li>
              With a Redis cache (<code>doc:&lcub;docId&rcub;:state</code>), 90%
              of reads are served in &lt;1 ms.
            </li>
            <li>
              The cache is populated after the first load and kept fresh by the
              Editor Service on every snapshot creation.
            </li>
            <li>
              TTL of 30 minutes evicts cold documents automatically; re‑fetching
              from S3 + recent ops is fast (&lt;100 ms).
            </li>
          </ul>
          <p>
            <strong>Cursors and locks</strong> are also stored in Redis with
            short TTLs (ephemeral data, no need for DB persistence).
          </p>
          <h3 style={headingStyles}>
            Snapshot Strategy: Every 50 Ops or 5 Minutes
          </h3>
          <h2>Why not every operation?</h2>
          <ul>
            <li>
              Storage would explode. Instead, we periodically create a full
              snapshot of the document and upload it to S3.
            </li>
            <li>
              50 operations or 5 minutes balances replay time (max 50 ops = ~50
              ms) with storage cost.
            </li>
            <li>
              The Reconciliation Service (a Kafka consumer) performs the
              snapshot in the background, so it doesn’t block editing.
            </li>
          </ul>
          <p>
            This approach bounds the worst‑case replay needed to bring a client
            up to date.
          </p>
          <h3 style={headingStyles}>Offline Editing & Sync</h3>
          <p>When the WebSocket drops:</p>
          <ul>
            <li>
              The client stores all local operations in IndexedDB with the last
              known <code>server_version</code>.
            </li>
            <li>User continues editing optimistically.</li>
            <li>
              On reconnect, the client sends a sync request with its queued ops.
            </li>
            <li>
              The server sends back all operations since the last known version.
            </li>
            <li>
              The client transforms its local ops against the server ops (using
              OT logic) and sends the transformed batch to the server.
            </li>
            <li>
              If automatic transformation fails (e.g., conflicting changes), a
              manual merge UI is shown.
            </li>
          </ul>
          <p>
            <strong>Improvement</strong>: we batch consecutive keystrokes
            locally before storing, reducing the sync payload.
          </p>
          <h3 style={headingStyles}>Version History & Rollback</h3>
          <p>
            Every snapshot becomes a named or automatic version. Rolling back
            creates a new operation (replace_all) and a new snapshot (version
            N+1) pointing to the restored content. This keeps the full history
            immutable and auditable.
          </p>
          <h3 style={headingStyles}>Data Stores</h3>
          <ul>
            <li>
              <strong>PostgreSQL:</strong> document metadata, permissions,
              append‑only op‑log (partitioned by <code>doc_id</code>), and
              snapshot references. Mature, ACID, excellent for point‑lookups and
              range scans.
            </li>
            <li>
              <strong>Kafka:</strong> streams every operation. Decouples the
              Editor Service from downstream consumers (Reconciliation,
              analytics, audit). Partitioned by <code>doc_id</code> so all ops
              for a document are ordered on the same partition.
            </li>
            <li>
              <strong>S3:</strong> cheap, durable blob storage for snapshots.{" "}
              <code>gzip</code> reduces size by ~70%. Lifecycle policies move
              old snapshots to Glacier.
            </li>
          </ul>
          <h2 style={headingStyles}>
            Scaling to Millions of Concurrent Editors
          </h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Component</th>
                <th style={tableCellStyles}>Scaling Approach</th>
                <th style={tableCellStyles}>Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>WebSocket Gateway</strong>
                </td>
                <td style={tableCellStyles}>
                  10K connections/instance, auto‑scale on connection count;
                  document‑affinity via consistent hashing
                </td>
                <td style={tableCellStyles}>
                  With 1M concurrent editors, ~120 instances (headroom
                  included).
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Editor Service</strong>
                </td>
                <td style={tableCellStyles}>
                  Stateless, horizontally scaled based on CPU; instances process
                  ops from <code>Kafka</code> partitions
                </td>
                <td style={tableCellStyles}>200+ instances for peak load.</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Redis</strong>
                </td>
                <td style={tableCellStyles}>
                  Cluster with sharding by <code>doc_id</code>; 50–100 nodes; 30
                  min TTL for state
                </td>
                <td style={tableCellStyles}>
                  95% cache hit rate; evicted docs rebuilt quickly.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>PostgreSQL</strong>
                </td>
                <td style={tableCellStyles}>
                  Write primary + read replicas; operations table sharded (or
                  partitioned) by <code>doc_id</code> hash; PgBouncer connection
                  pooling
                </td>
                <td style={tableCellStyles}>
                  Handles 1M ops/sec by batching inserts.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Kafka</strong>
                </td>
                <td style={tableCellStyles}>
                  20+ brokers, 100 partitions for <code>doc.operations</code>;
                  7‑day retention
                </td>
                <td style={tableCellStyles}>
                  Absorbs bursts, replays for disaster recovery.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>S3</strong>
                </td>
                <td style={tableCellStyles}>
                  Multiple prefixes to increase request rate; CDN for popular
                  documents
                </td>
                <td style={tableCellStyles}>
                  3,000+ snapshot writes/sec at scale.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Network</strong>
                </td>
                <td style={tableCellStyles}>
                  ~60 Gbps total; uses cloud VPC with 100 Gbps capacity
                </td>
                <td style={tableCellStyles}>
                  Lines up with regional infrastructure.
                </td>
              </tr>
            </tbody>
          </table>
          <h2 style={headingStyles}>
            Important Improvements Over a Naive Design
          </h2>
          <ol>
            <li>
              Document‑affinity routing removes the need for external pub/sub
              between gateway instances, simplifying broadcasting.
            </li>
            <li>
              Canonical state cache in Redis avoids replaying op‑logs for every
              read, reducing latency and DB load by 90%.
            </li>
            <li>
              Snapshot strategy ensures fast start‑up and recovery—worst‑case
              replay bounded to 50 ops.
            </li>
            <li>
              Kafka decoupling allows independent scaling of reconciliation,
              analytics, and audit services without touching the critical
              editing path.
            </li>
            <li>
              Offline sync with OT reconciliation reuses the same transformation
              logic, keeping the system simple.
            </li>
            <li>
              Lazy loading for large documents (&gt;100K characters) loads only
              the visible portion, reducing bandwidth and rendering time.
            </li>
          </ol>
          <h2 style={headingStyles}>Risks & Mitigations</h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Risk</th>
                <th style={tableCellStyles}>Mitigation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Gateway instance failure</strong>
                </td>
                <td style={tableCellStyles}>
                  Clients reconnect to next instance in hash ring; resync via
                  Redis/S3.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Inconsistent operation order</strong>
                </td>
                <td style={tableCellStyles}>
                  Server‑assigned <code>server_version</code> as global
                  sequence; invalid ops rejected &amp; logged.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Hot document overload</strong>
                </td>
                <td style={tableCellStyles}>
                  Document affinity limits fans‑out; if needed, we can split a
                  document into sections (future).
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Redis eviction under memory pressure</strong>
                </td>
                <td style={tableCellStyles}>
                  LRU with TTL; evicted docs rebuilt from S3+ops on next access,
                  adding ~50ms.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Offline sync conflicts</strong>
                </td>
                <td style={tableCellStyles}>
                  Fallback to manual merge UI; user chooses version(s).
                </td>
              </tr>
            </tbody>
          </table>
        </>
      );
    },
  },
  leaderboard: {
    overview:
      "A unified ranking platform for songs, videos, game leaderboards, and dynamic content lists. The system must handle millions of events per second, serve hundreds of millions of concurrent queries, deliver real-time top-K results (<1 second lag), and support time‑windowed, regional, and category‑specific rankings. After evaluating pure in‑memory, time‑series, and hybrid architectures, we recommend a Hybrid Approach—Redis Sorted Sets for real‑time reads, Kafka for durable event streaming, and a persistent database for disaster recovery and historical analysis. This design balances latency, durability, and cost, and is the industry standard for large‑scale gaming (Fortnite, PUBG) and streaming platforms (Spotify, YouTube)",
    functional: [
      "CRUD on list entities (video, song, player, dynamic list).",
      "Query top‑K by region and category.",
      "Time windows: day, week, month, all‑time.",
      "Real‑time updates (<1s lag) with soft real‑time top‑K delivery.",
    ],
    nfr: [
      {
        k: "Scale",
        v: "1M events/sec ingestion, billions of tracked entities globally",
      },
      {
        k: "CAP",
        v: "Availability >> Consistency (eventual consistency acceptable).",
      },
      {
        k: "Latency",
        v: "Top‑K response <100ms (target p99), updates visible <1s.",
      },
      {
        k: "Accuracy",
        v: "Minor ranking errors tolerable (e.g., rank #100 vs #101).",
      },
    ],
    note: () => {
      return (
        <>
          <h2 style={headingStyles}>
            Chosen Architecture: Hybrid (Redis + Kafka + DB)
          </h2>
          <p>
            We combine three proven components, each with a clear
            responsibility:
          </p>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Component</th>
                <th style={tableCellStyles}>Role</th>
                <th style={tableCellStyles}>Why</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Kafka</strong>
                </td>
                <td style={tableCellStyles}>
                  Decouple writes from processing; guarantee ordering per
                  entity.
                </td>
                <td style={tableCellStyles}>
                  1M events/sec with partitioning; replayable stream for
                  recovery.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Redis Sorted Sets</strong>
                </td>
                <td style={tableCellStyles}>
                  Real‑time leaderboard reads (top‑K, player rank).
                </td>
                <td style={tableCellStyles}>
                  O(log N) operations, &lt;1ms response for 10M entries.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Database (PostgreSQL/Cassandra)</strong>
                </td>
                <td style={tableCellStyles}>
                  Persistent source‑of‑truth for all score events; disaster
                  recovery.
                </td>
                <td style={tableCellStyles}>
                  Durable, supports complex historical queries, cost‑effective
                  storage.
                </td>
              </tr>
            </tbody>
          </table>
          <h5 style={headingStyles}>Write Path</h5>
          <p>
            <strong>Client &rarr; API Gateway &rarr; Score Service:</strong>{" "}
            Validates and deduplicates incoming client requests.
          </p>
          <ul>
            <li>
              <strong>
                Kafka (<code>score.updated</code>):
              </strong>{" "}
              Streams the verified score update events to downstream consumers.
            </li>
            <li>
              <strong>Redis Consumer:</strong> Updates multiple Sorted Sets in
              real‑time (global, regional, daily, etc.).
            </li>
            <li>
              <strong>DB Consumer:</strong> Inserts the event into permanent
              storage asynchronously for eventual consistency.
            </li>
          </ul>
          <h5>Read Path</h5>
          <p>
            <code>Client → Ranking Service</code> → Redis <code>ZREVRANGE</code>{" "}
            (instant top‑K) or <code>ZREVRANK</code> (player rank).   If Redis
            miss (cold start / crash) → fallback to DB (slower, ~100ms) and
            trigger Redis rebuild.
          </p>
          <h2 style={headingStyles}>Why Not the Other Approaches?</h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Approach</th>
                <th style={tableCellStyles}>Pros</th>
                <th style={tableCellStyles}>Cons</th>
                <th style={tableCellStyles}>Verdict</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Redis-Only</strong>
                </td>
                <td style={tableCellStyles}>Simplest, fastest.</td>
                <td style={tableCellStyles}>
                  No persistence (crash = data loss), memory cost grows
                  linearly, cannot query history.
                </td>
                <td style={tableCellStyles}>
                  Too risky for production at scale.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Time‑Series DB (InfluxDB)</strong>
                </td>
                <td style={tableCellStyles}>
                  Great for historical trends, compressed storage.
                </td>
                <td style={tableCellStyles}>
                  Queries ~100ms (too slow for real‑time), complex windowed
                  aggregation, not suitable for sub‑second leaderboards.
                </td>
                <td style={tableCellStyles}>
                  Use for analytics, not for live ranking.
                </td>
              </tr>
            </tbody>
          </table>
          <p>
            Our hybrid gives real‑time + durability + scalability with
            manageable complexity
          </p>
          <h3 style={headingStyles}>Event Ingestion & Deduplication</h3>
          <ul>
            <li>
              <strong>Endpoint:</strong> <code>POST /api/v1/scores/view</code>
            </li>
            <li>
              <strong>Deduplication:</strong> Redis key{" "}
              <code>view_dedup:&#123;user_id&#125;:&#123;entity_id&#125;</code>{" "}
              with a 5‑minute TTL prevents double‑counting.
            </li>
            <li>
              <strong>Kafka partitioning:</strong> Key = <code>entity_id</code>{" "}
              hash ensures all events for the same video/player land in the same
              partition, preserving order and avoiding race conditions during
              score increments.
            </li>
          </ul>
          <h3 style={headingStyles}>Redis Sorted Set Key Strategy</h3>
          <p>
            To avoid key explosion, we use lazy initialization and TTL‑based
            expiration.
          </p>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Leaderboard Type</th>
                <th style={tableCellStyles}>Key Pattern</th>
                <th style={tableCellStyles}>TTL</th>
                <th style={tableCellStyles}>Example</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Global all‑time</strong>
                </td>
                <td style={tableCellStyles}>
                  <code>lb:global:alltime</code>
                </td>
                <td style={tableCellStyles}>none</td>
                <td style={tableCellStyles}>–</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Daily</strong>
                </td>
                <td style={tableCellStyles}>
                  <code>lb:global:daily:&#123;YYYY-MM-DD&#125;</code>
                </td>
                <td>7 days</td>
                <td style={tableCellStyles}>
                  <code>lb:global:daily:2026-06-21</code>
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Weekly</strong>
                </td>
                <td style={tableCellStyles}>
                  <code>lb:global:weekly:&#123;YYYY&#125;-W&#123;ww&#125;</code>
                </td>
                <td style={tableCellStyles}>90 days</td>
                <td style={tableCellStyles}>
                  <code>lb:global:weekly:2026-W25</code>
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Monthly</strong>
                </td>
                <td style={tableCellStyles}>
                  <code>lb:global:monthly:&#123;YYYY-MM&#125;</code>
                </td>
                <td style={tableCellStyles}>365 days</td>
                <td style={tableCellStyles}>
                  <code>lb:global:monthly:2026-06</code>
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Regional</strong>
                </td>
                <td style={tableCellStyles}>
                  <code>lb:&#123;region&#125;:alltime</code>
                </td>
                <td style={tableCellStyles}>none</td>
                <td style={tableCellStyles}>
                  <code>lb:US:alltime</code>
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Category</strong>
                </td>
                <td style={tableCellStyles}>
                  <code>lb:&#123;category&#125;:alltime</code>
                </td>
                <td style={tableCellStyles}>none</td>
                <td style={tableCellStyles}>
                  <code>lb:music:alltime</code>
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Regional + Time</strong>
                </td>
                <td style={tableCellStyles}>
                  <code>
                    lb:&#123;region&#125;:&#123;window&#125;:&#123;date&#125;
                  </code>
                </td>
                <td style={tableCellStyles}>follows time TTL</td>
                <td style={tableCellStyles}>
                  <code>lb:US:daily:2026-06-21</code>
                </td>
              </tr>
            </tbody>
          </table>
          <ul>
            <li>
              <strong>Update:</strong>{" "}
              <code>ZINCRBY lb:US:daily:2026-06-21 1 video123</code> on every
              view event.
            </li>
            <li>
              <strong>Query:</strong>{" "}
              <code>ZREVRANGE lb:global:alltime 0 9 WITHSCORES</code> (top‑10).
            </li>
            <li>
              <strong>Memory:</strong> ~1 GB per 10M entries; with TTLs the
              active set stays compact. Rarely used leaderboards (e.g., old
              weeks) auto‑expire.
            </li>
          </ul>
          <h3 style={headingStyles}>Time‑Window Aggregation</h3>
          <ul>
            <li>
              <strong>Daily &rarr; Weekly:</strong> A weekly cron job runs{" "}
              <code>ZUNIONSTORE</code> on the last 7 daily keys. This generates
              an exact weekly leaderboard without re‑ingesting raw events.
            </li>
            <li>
              <strong>Monthly:</strong> Follows the exact same pattern using
              daily unions.
            </li>
            <li>
              <strong>All‑time:</strong> Accumulates indefinitely, using
              pagination and sharding to handle growth over time.
            </li>
          </ul>
          <h3 style={headingStyles}>Handling Score Ties</h3>
          <ul>
            <li>
              <strong>Deterministic ranking:</strong> We embed a timestamp
              tiebreaker in the score itself:{" "}
              <code>composite_score = raw_score + (timestamp / 10^12)</code>.
            </li>
            <li>
              <strong>Behavior:</strong> For equal raw scores, the player who
              reached it earlier ranks higher.
            </li>
            <li>
              <strong>Storage:</strong> This value is stored as a float and
              works seamlessly with Redis <code>ZINCRBY</code>.
            </li>
          </ul>
          <h3 style={headingStyles}>Regional & Category Multi‑Tenancy</h3>
          <ul>
            <li>
              <strong>Payload metadata:</strong> Each event carries region and
              category attributes.
            </li>
            <li>
              <strong>Atomic execution:</strong> The consumer updates all
              relevant Sorted Sets using a pipelined Lua script for atomicity.
            </li>
            <li>
              <strong>Lazy initialization:</strong> To avoid memory waste, keys
              are created only when the first event arrives for that specific
              combination.
            </li>
            <li>
              <strong>Horizontal scalability:</strong> For massive isolation,
              Redis clusters can be sharded by region in the future.
            </li>
          </ul>
          <h3 style={headingStyles}>Disaster Recovery & Consistency</h3>
          <ul>
            <li>
              <strong>Redis crash:</strong> Rebuild from DB using a nightly job
              that replays <code>SUM(score_delta)</code> grouped by entity.
              Rebuilding 10M entries takes ~10 minutes – acceptable for disaster
              recovery.
            </li>
            <li>
              <strong>Ongoing sync:</strong> A nightly job compares the Redis
              top‑100 against the DB, triggering alerts if there is a mismatch
              of more than 5 items.
            </li>
            <li>
              <strong>Kafka health:</strong> Kafka offsets are persisted and
              consumer lag is monitored. If lag exceeds 1 minute, the system
              alerts on leaderboard staleness.
            </li>
          </ul>
          <h3>Trending (Time‑Decay) Algorithm</h3>
          <p>
            For “trending now” lists where recency dominates total views, we
            apply a batch‑computed time‑decay score:
          </p>
          <p>
            <code>trending_score = engagement / (age_in_hours + 2)^1.8</code>
          </p>
          <ul>
            <li>
              <strong>Engagement metric:</strong>{" "}
              <code>
                Engagement = views + likes*10 + comments*20 + shares*30
              </code>
              .
            </li>
            <li>
              <strong>Hourly batch job:</strong> Recalculates scores for all
              entities updated in the last 7 days, then stores them in{" "}
              <code>lb:trending:&#123;region&#125;</code> with a 2‑hour TTL.
            </li>
            <li>
              <strong>Performance:</strong> This keeps queries fast via
              pre-computation and effectively surfaces rising content rather
              than just all‑time champions.
            </li>
          </ul>
          <h2 style={headingStyles}>Scaling & Performance</h2>
          <ul>
            <li>
              <strong>Kafka capacity:</strong> 100 partitions, each handling
              ~10K events/sec &rarr; 1M events/sec total. Add partitions to
              scale.
            </li>
            <li>
              <strong>Redis Cluster:</strong> Sharded by leaderboard key
              (CRC16). 10 master nodes can handle 1M <code>ZINCRBY</code>/sec.
              Reads offloaded to replicas.
            </li>
            <li>
              <strong>Application cache:</strong> Top‑100 results cached in
              service memory (refresh every 10s) to absorb 90% of reads.
            </li>
            <li>
              <strong>CDN optimization:</strong> API responses for public
              trending lists cached at edge with 1‑minute TTL &rarr; &lt;50ms
              global latency.
            </li>
            <li>
              <strong>Network overhead:</strong> Connection pooling and
              pipelining reduce network overhead per consumer instance.
            </li>
          </ul>
          <h2 style={headingStyles}>Projected Resource Footprint</h2>
          <ul>
            <li>
              <strong>Active Redis memory:</strong> ~20 GB for all hot
              leaderboards (10M entries &times; ~2 GB, many TTL‑managed).
            </li>
            <li>
              <strong>Kafka throughput:</strong> 1M msg/s @ 100 bytes/msg &rarr;
              ~100 MB/s.
            </li>
            <li>
              <strong>DB write rate:</strong> Same as Kafka throughput, handled
              via batch‑insert operations.
            </li>
          </ul>
          <h2 style={headingStyles}> Improvements Over Naïve Designs</h2>
          <ol>
            <li>
              <strong>Memory optimization:</strong> Lazy key creation + TTL
              avoids 200+ leaderboards &times; 1 GB memory explosion.
            </li>
            <li>
              <strong>Deterministic ranking:</strong> Timestamp tiebreaker gives
              deterministic ranking without extra queries.
            </li>
            <li>
              <strong>Race condition prevention:</strong> Kafka ordering by
              entity eliminates race conditions in score increments.
            </li>
            <li>
              <strong>Atomic updates:</strong> Pipelined Lua scripts atomically
              update multiple Sorted Sets per event.
            </li>
            <li>
              <strong>High availability:</strong> Hybrid fallback ensures
              availability even if Redis restarts (reads from DB while
              rebuilding).
            </li>
            <li>
              <strong>Latency control:</strong> Batch trending decouples recency
              calculation from the real‑time pipeline, keeping latency low.
            </li>
            <li>
              <strong>Scalability alternative:</strong> Probabilistic top‑K
              (optional) for “viral” feeds: Count‑Min Sketch + Heap can
              approximate top‑100 with 95% accuracy using 100&times; less
              memory. We can introduce this later if trending volume explodes.
            </li>
          </ol>
          <h3 style={headingStyles}> Monitoring & Alerts</h3>
          <ul>
            <li>
              <strong>Real‑time dashboards:</strong> Track top‑10 per
              leaderboard, request rate, and p99 latency.
            </li>
            <li>
              <strong>Critical alerts:</strong> Fire when Kafka consumer lag
              &gt; 60s, Redis memory &gt; 80%, DB replication lag &gt; 10s, or
              when a batch job fails or its duration is &gt;2&times; normal.
            </li>
            <li>
              <strong>Consistency validation:</strong> Execute a nightly Redis
              vs DB top‑100 diff check.
            </li>
          </ul>
        </>
      );
    },
  },
  "chat-system": {
    overview:
      "Mission-critical payment processing handling authorization, capture, and settlement with exactly-once semantics.",
    functional: [
      "Register/login via phone/email",
      "1:1 & group messaging (text, image, video, file up to 100MB)",
      "Message history with pagination",
      "Delivery/read receipts (single/double/blue ticks)",
      "Last seen & online status",
      "Push notifications for offline users",
    ],
    nfr: [
      {
        k: "Scale",
        v: "1B users, 100M DAU, 100B msgs/day. >10M concurrent WebSocket connections",
      },
      { k: "Latency", v: "Message latency <100ms (online), no message loss" },
      {
        k: "Durability",
        v: "At‑least‑once delivery (duplicates tolerable, handled via dedup)",
      },
      { k: "CAP", v: "Availability >> Consistency (eventual)" },
      {
        k: "Reliability",
        v: "High reliability: 99.99% uptime, region failover <5min",
      },
    ],
    note: () => {
      const tableStyle = {
        width: "100%",
        borderCollapse: "collapse",
        fontSize: 14,
        margin: "16px 0",
      } as const;

      return (
        <>
          <h5 style={headingStyles}>
            Data flow for a typical message (online recipient):
          </h5>
          <p>
            Client → WebSocket Gateway → Chat Service → Validate & persist to
            Cassandra, check Redis for recipient’s connection → deliver via
            Gateway → Ack back to sender.
          </p>

          <h2>Core Design Decisions & Rationale</h2>
          <h4> Real‑Time Transport: WebSocket</h4>
          <ul>
            <li>
              <strong>Why</strong>: Full‑duplex, persistent connection allows
              server push with minimal overhead. Polling would generate billions
              of requests/minute.
            </li>
            <li>
              <strong>Optimization</strong>: Ping/pong every 30s; 60s TTL
              auto‑detects disconnection. Sharding Gateways with consistent
              hashing (hash(user_id)) enables horizontal scaling to 100M
              connections.
            </li>
          </ul>
          <h4>Database Choices</h4>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Data</th>
                <th style={tableCellStyles}>Store</th>
                <th style={tableCellStyles}>Why</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>User profiles, groups</td>
                <td style={tableCellStyles}>PostgreSQL (primary/replicas)</td>
                <td style={tableCellStyles}>
                  Strong consistency, rich queries, manageable write volume.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Messages (1:1 & group)</td>
                <td style={tableCellStyles}>Cassandra (wide-column)</td>
                <td style={tableCellStyles}>
                  100K+ writes/sec per node, linear scalability, TTL for
                  auto-deletion, eventual consistency aligns with CAP choice.
                  Partition by conversation_id (sorted user pair) for
                  single-partition retrieval of a chat.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  Presence, online status, offline queues
                </td>
                <td style={tableCellStyles}>Redis</td>
                <td style={tableCellStyles}>
                  Sub-millisecond operations, built-in TTL for ephemeral data,
                  Pub/Sub for status broadcasts, Streams for reliable offline
                  message buffering.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Media files</td>
                <td style={tableCellStyles}>S3 + CDN (CloudFront)</td>
                <td style={tableCellStyles}>
                  Infinite storage, 99.999999999% durability, presigned URLs
                  offload server bandwidth. CDN caches 95% of reads.
                </td>
              </tr>
            </tbody>
          </table>
          <h4 style={headingStyles}>Offline Message Guarantee (No Loss)</h4>
          <ul>
            <li>
              <strong>Detection:</strong> Chat Service checks Redis
              websocket_registry for recipient's connection.
            </li>

            <li>
              <strong>Immediate queue:</strong> If offline, write message to
              Redis Stream stream:user:&#123;id&#125;:messages.
            </li>

            <li>
              <strong>Durable store:</strong> Always persist to Cassandra first
              (source of truth).
            </li>

            <li>
              <strong>Push:</strong> Trigger APNS/FCM notification.
            </li>

            <li>
              <strong>Reconnect sync:</strong> On WebSocket connect, client
              sends last_sync_timestamp; service drains Redis Stream + falls
              back to Cassandra for older messages.
            </li>

            <li>
              <strong>Cleanup:</strong> Delivered messages are acknowledged and
              removed from Stream. Stream TTL is 7 days; beyond that, Cassandra
              covers.
            </li>
          </ul>
          <p>
            <strong> Why Redis Streams?</strong> Fast FIFO with consumer groups,
            message persistence (no loss on restart), and atomic XADD/XDEL –
            perfect for transient queues without a full message broker.
          </p>
          <h4 style={headingStyles}>At‑Least‑Once Delivery & Deduplication</h4>
          <ul>
            <li>
              Client-generated client_message_id (UUID) ensures idempotent
              sending.
            </li>

            <li>Server assigns server_message_id and timestamp.</li>

            <li>
              On ack timeout (5s), client retries with same client_message_id;
              server checks existence before inserting.
            </li>

            <li>
              Client deduplicates incoming messages using a local sliding window
              of last-seen message_ids.
            </li>

            <li>
              <strong>Trade-off:</strong> Simpler than distributed transactions;
              occasional duplicate shown once in a while is acceptable for chat
              UX.
            </li>
          </ul>
          <h4 style={headingStyles}> Media Upload (up to 100MB)</h4>
          <ul>
            <li>
              <strong>Presigned S3 URL flow:</strong> Client → Media Service →
              receive upload URL (valid 15min) → upload directly to S3.
            </li>

            <li>
              <strong>Why:</strong> Bypasses backend, saves ingress bandwidth,
              supports parallel uploads.
            </li>

            <li>
              Thumbnail generation via S3 event → Lambda; CDN delivery ensures
              global fast access.
            </li>

            <li>
              <strong>Security:</strong> presigned URLs with expiration, content
              type validation.
            </li>
          </ul>
          <h4 style={headingStyles}>Group Messaging Efficiency</h4>
          <ul>
            <li>
              <strong>Single copy storage:</strong> Message stored once in
              Cassandra group_messages table, keyed by group_id.
            </li>

            <li>
              <strong>Fanout-on-write:</strong> Chat Service fetches member
              list, checks online status, delivers to online members' WebSocket
              connections, queues offline members in Redis Streams.
            </li>

            <li>
              <strong>Optimization for large groups (256 members):</strong>{" "}
              Deliver asynchronously using internal message queue (e.g., Kafka)
              to avoid blocking the sender. (See Section 5 – Improvements).
            </li>
          </ul>
          <h4 style={headingStyles}>Presence & Last Seen</h4>
          <ul>
            <li>
              <strong>Heartbeat-based:</strong> Client pings every 30s; Gateway
              updates Redis user:&#123;id&#125;:last_seen with TTL 60s.
            </li>

            <li>Online if TTL not expired; offline otherwise.</li>

            <li>
              Broadcast only state changes (online→offline) via Redis Pub/Sub to
              subscribed contacts.
            </li>

            <li>
              <strong>Why TTL:</strong> Automatic cleanup – no need to manually
              sweep dead connections.
            </li>
          </ul>
          <h4 style={headingStyles}>Read Receipts & Typing Indicators</h4>
          <ul>
            <li>
              <strong>Receipts:</strong> Event-driven – when message enters
              viewport, client sends batch read request; status updated in
              Cassandra, and a push event notifies sender via WebSocket (blue
              tick).
            </li>

            <li>
              <strong>Typing:</strong> Fire-and-forget via WebSocket, throttled
              to 1 event/3s, never persisted. Significantly reduces DB load.
            </li>
          </ul>
          <h4 style={headingStyles}>Search</h4>
          <ul>
            <li>
              Async indexing via Cassandra change-data-capture → Elasticsearch.
            </li>

            <li>
              Index only last 6 months for cost; older searches fall back to
              slower Cassandra scans.
            </li>

            <li>Searches are scoped to user's own conversations.</li>
          </ul>
          <h2 style={headingStyles}>API Overview</h2>
          <table>
            <thead>
              <tr>
                <th>Operation</th>
                <th>Endpoint</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody style={tableStyle}>
              <tr>
                <td style={tableCellStyles}>Register/Login</td>
                <td style={tableCellStyles}>POST /v1/user/register, /login</td>
                <td style={tableCellStyles}>OTP/email, returns JWT</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>WebSocket connect</td>
                <td style={tableCellStyles}>WS /v1/connect</td>
                <td style={tableCellStyles}>
                  JWT auth, upgrade, register in Redis
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Send message</td>
                <td style={tableCellStyles}>WS /v1/messages/send</td>
                <td style={tableCellStyles}>
                  Payload: receiver_id, content, type, client_msg_id
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Message history</td>
                <td style={tableCellStyles}>
                  GET /v1/messages/&#123;userId&#125;?before=&limit=
                </td>
                <td style={tableCellStyles}>Paginated from Cassandra</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Mark read</td>
                <td style={tableCellStyles}>
                  POST /v1/messages/&#123;messageId&#125;/read (or batch)
                </td>
                <td style={tableCellStyles}>Updates read receipt</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Media upload URL</td>
                <td style={tableCellStyles}>POST /v1/media/upload/url</td>
                <td style={tableCellStyles}>Returns presigned PUT URL</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Group creation</td>
                <td style={tableCellStyles}>POST /v1/groups/create</td>
                <td style={tableCellStyles}>member list, admin</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Group messages</td>
                <td style={tableCellStyles}>
                  GET /v1/groups/&#123;groupId&#123;/messages
                </td>
                <td style={tableCellStyles}>same pagination</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Presence subscription</td>
                <td style={tableCellStyles}>
                  WS /v1/user/&#123;userId&#123;/isOnline
                </td>
                <td style={tableCellStyles}>push on status change</td>
              </tr>
            </tbody>
          </table>
          <h2 style={headingStyles}>
            Proposed Improvements (beyond initial design)
          </h2>
          <p>
            While the core design meets all requirements, I recommend these
            enhancements for better scalability, reliability, and operational
            safety:
          </p>
          <ol>
            <li>
              <strong>
                Introduce a distributed message broker (Kafka) for ingestion
              </strong>
            </li>
            Current: Chat Service directly writes to Cassandra and routes to
            Gateway. Under extreme load (1M+ msgs/s), Cassandra could become a
            bottleneck; backpressure on WebSocket Gateway could drop
            connections. Improvement: Incoming messages are immediately
            published to Kafka. Asynchronous workers consume, persist to
            Cassandra, and trigger delivery. This decouples real‑time path from
            durable storage, smooths traffic spikes, and enables replay for
            recovery. Trade‑off: Adds ~10ms latency for the additional hop, but
            still far below 100ms target and vastly increases reliability.
            <li>
              <strong>Idempotency for media processing</strong>
            </li>
            <ul>
              <li>
                Add an idempotency key to the presigned URL request to avoid
                duplicate S3 uploads if client retries. Use a status field
                (PENDING, COMPLETED) in a media metadata table.
              </li>
            </ul>
            <li>
              <strong>Graceful WebSocket shutdown & connection draining</strong>
            </li>
            <ul>
              <li>
                Before taking a Gateway instance offline, stop accepting new
                connects, wait for inflight messages to be delivered, and
                transfer existing connections to other instances with a redirect
                signal.
              </li>
            </ul>
            <li>
              <strong>Rate limiting and abuse prevention</strong>
            </li>
            <ul>
              <li>
                Enforce per‑user rate limits on sending (e.g., 100 msgs/sec) at
                the Gateway and API level. Use token buckets implemented with
                Redis.
              </li>
            </ul>
            <li>
              <strong>
                End‑to‑End Encryption (E2EE) – optional but mention
              </strong>
            </li>
            <ul>
              <li>
                If privacy is a requirement, implement the Signal Protocol on
                top of this transport; the backend remains message‑blind.
                However, E2EE conflicts with server‑side search, so we’d need
                client‑side indexing.
              </li>
            </ul>
            <li>
              <strong>Geo‑distribution</strong>
            </li>
            <ul>
              <li>
                Deploy WebSocket Gateways in multiple regions, directing users
                to the nearest one. Use Cassandra multi‑DC replication (RF=3 per
                region) for low‑latency reads. Redis can be replicated or use
                regional clusters with presence sync via a lightweight
                cross‑region bridge.
              </li>
            </ul>
          </ol>
          <h2 style={headingStyles}>Scaling Numbers & Resource Planning</h2>
          <ul>
            <li>
              <strong>Gateways:</strong> 1 instance handles 100K concurrent
              WebSockets → 100 instances for 10M, 1000 for 100M.
            </li>

            <li>
              <strong>Cassandra:</strong> 100K writes/sec/node → ~10 nodes for
              1M messages/sec, with RF=3 and overhead.
            </li>

            <li>
              <strong>Redis:</strong> Store presence for 100M online users: each
              entry ~200 bytes → ~20GB memory. Shard across a cluster.
            </li>

            <li>
              <strong>Bandwidth:</strong> 100TB messages/day + media → heavy CDN
              offload keeps origin traffic manageable.
            </li>
          </ul>
        </>
      );
    },
  },
  "distributed-job-scheduler": {
    overview:
      "We’re building a high‑throughput, at‑least‑once job scheduler that can handle millions of jobs per day with thousands of new jobs per second.\
        The system must support immediate, one‑time, and cron‑based schedules, DAG dependencies, retries with backoff, priority queues, and cancellation – all while keeping scheduling latency ≤ 2 seconds of the requested time. \
        The design uses a battle‑tested stack (PostgreSQL for job definitions, Kafka for durable work queues, Redis for real‑time state/locking) with a few carefully chosen custom components where off‑the‑shelf solutions fall short.\
          I’ll walk you through the architecture, the key decisions, and a few critical improvements that turn a good design into a production‑ready one.",
    functional: [
      "user can create/schedule a job(immediate/future/cron)",
      "Monitor the status of job (real time)",
      "Support update/cancel schedule jobs",
    ],
    nfr: [
      {
        k: "Scale",
        v: "Millions of jobs/day, thousands/sec at peak, 100s of executor instances",
      },
      {
        k: "Latency",
        v: "Job execution must start within ±2 seconds of its scheduled time",
      },
      {
        k: "Reliability",
        v: "At‑least‑once execution, no lost jobs on failure, idempotency required",
      },
      {
        k: "Availability",
        v: "AP (Availability > Consistency) – eventual consistency acceptable",
      },
      {
        k: "Scheduling",
        v: "One‑time, cron (with timezone support), immediate triggers, DAG dependencies",
      },
      {
        k: "Operability",
        v: "Retries (configurable backoff), dead letter queue, priority, cancellation",
      },
      {
        k: "Backfill",
        v: "Ability to run jobs that were missed while the scheduler was down",
      },
    ],
    note: () => {
      const tableCellStyles = {
        padding: "10px 12px",
        border: "1px solid #e5e7eb",
      };

      return (
        <>
          <h2 style={headingStyles}>Technology stack:</h2>
          <ul>
            <li>
              <strong>PostgreSQL</strong> – source of truth for all job
              definitions, run history, and DAG links.
            </li>
            <li>
              <strong>Kafka</strong> – durable, partitioned messaging for
              at‑least‑once delivery and consumer scaling.
            </li>
            <li>
              <strong>Redis</strong> – distributed locks, executor heartbeats, a
              real‑time time‑ordered queue for low‑latency scheduling, and a
              small job cache.
            </li>
            <li>
              <strong>Kubernetes</strong> – all services (API, scheduler,
              workflow engine, executors) are deployed as stateless pods for
              easy horizontal scaling.
            </li>
          </ul>

          <h2 style={headingStyles}>Meeting the ±2s Scheduling Latency</h2>
          <p>
            <strong>Problem</strong>: A naive polling‑based scheduler that
            queries the DB every 20 seconds would introduce up to 20s of delay,
            violating our SLA.
          </p>
          <p>
            Decision: Hybrid scheduling – bulk population of a Redis
            time‑ordered set (ZSET), then real‑time fire.
          </p>
          <ul>
            <li>
              A <strong>Scheduler service</strong> (leader elected via Redis
              lock) periodically scans the DB for jobs that will become due in
              the next few minutes and inserts them into a Redis ZSET, sorted by{" "}
              <code>next_run_time</code>.
            </li>
            <li>
              The same <strong>Scheduler</strong> then polls the ZSET using a
              blocking pop (or a tight loop with 100ms sleep) for the next job
              whose time is ≤ now. As soon as it appears, the job is published
              to Kafka and removed from the ZSET.
            </li>
            <li>
              This decouples the <strong>batch DB scan</strong> (which can run
              every 30–60s) from the actual firing, giving us sub‑second
              dispatch latency.
            </li>
          </ul>
          <h3 style={headingStyles}>Why Redis ZSET?</h3>
          <ul>
            <li>
              <code>ZRANGEBYSCORE</code> with a score (timestamp) gives O(log N
              + K) retrieval.
            </li>
            <li>
              The <strong>Scheduler</strong> can block on <code>BZPOPMIN</code>{" "}
              (Redis 5+) to wait for the earliest job, eliminating polling
              entirely for the hot path.
            </li>
            <li>
              Much simpler and cheaper than building a custom{" "}
              <strong>in‑memory time‑wheel</strong>, while still meeting our 2s
              requirement.
            </li>
          </ul>
          <h2 style={headingStyles}>Kafka as the Universal Work Queue</h2>
          <p>
            We use Kafka for all job‑related events (run, retry, dead, cancel,
            completed).
          </p>
          <h3 style={headingStyles}>Why not RabbitMQ or SQS?</h3>
          <ul>
            <li>
              <strong>Durability:</strong> Kafka retains messages for 7 days,
              giving us the ability to replay and backfill without extra
              storage.
            </li>
            <li>
              <strong>Throughput:</strong> Kafka can easily handle &gt;10k
              messages/sec with partitioning, matching our peak load.
            </li>
            <li>
              Partitioning by <code>job_id</code> ensures ordering for retries
              and status updates of the same job, preventing race conditions.
            </li>
            <li>
              <strong>Consumer groups</strong> allow us to horizontally scale
              executor consumers without complex coordination.
            </li>
          </ul>
          <h2 style={headingStyles}>
            DAG Dependencies – Dedicated Workflow Engine
          </h2>
          <p>
            Instead of baking dependency checks into the time‑based scheduler
            (which would couple scheduling and workflow logic), we introduced a
            separate Workflow Engine service.
          </p>
          <h5 style={headingStyles}>How it works: </h5>
          <ul>
            <li>
              When a job completes successfully, it publishes a{" "}
              <code>job.completed</code> event to Kafka.
            </li>
            <li>
              The <strong>Workflow Engine</strong> subscribes to this topic. For
              each completed job, it queries the DB to find any downstream jobs
              whose all dependencies are now satisfied (e.g., all upstream jobs
              succeeded for that scheduled date).
            </li>
            <li>
              It then publishes the dependent jobs to the{" "}
              <strong>run topic</strong>.
            </li>
          </ul>
          <h5 style={headingStyles}>Benefits:</h5>
          <ul>
            <li>
              <strong>Separation of concerns</strong> – time scheduling and DAG
              traversal are independent, easier to test and scale.
            </li>
            <li>
              <strong>Parallelism</strong> – jobs at the same DAG level are
              triggered simultaneously.
            </li>
            <li>
              <strong>Cycle detection</strong> happens once at job creation time
              using DFS, rejecting invalid DAGs immediately.
            </li>
          </ul>
          <h2 style={headingStyles}>At‑Least‑Once Execution & Idempotency</h2>
          <p>
            We deliberately choose at‑least‑once semantics over exactly‑once
            because:
          </p>
          <ul>
            <li>
              <strong>Exactly‑once</strong> in distributed systems requires
              Kafka transactions and two‑phase commits, which slow down the hot
              path and add complexity.
            </li>
            <li>
              Our domain (job scheduling) can tolerate duplicate attempts if
              jobs are <strong>idempotent</strong>.
            </li>
            <li>
              We enforce idempotency at the infrastructure level by:
              <ul>
                <li>
                  Giving each <code>JobRun</code> a unique <code>run_id</code>.
                </li>
                <li>
                  Using a DB unique constraint on{" "}
                  <code>(job_id, scheduled_at)</code> so that if an executor
                  restarts and tries to create a duplicate run, it fails safely.
                </li>
                <li>
                  Clearly documenting that user‑provided job code must handle
                  repeated execution gracefully (upsert instead of insert, check
                  state before acting).
                </li>
              </ul>
            </li>
          </ul>
          <h2 style={headingStyles}>
            {" "}
            Retry with Exponential Backoff & No Thundering Herd
          </h2>
          <h5 style={headingStyles}>Improvement over original design:</h5>
          <p>
            Instead of having a retry consumer that sleeps for the retry delay
            (blocking a thread), we reuse the Redis time‑ordered set pattern.
          </p>
          <ul>
            <li>
              On job failure, the executor publishes a retry request to the{" "}
              <strong>retry topic</strong>, carrying a{" "}
              <code>scheduled_retry_at</code> timestamp.
            </li>
            <li>
              A lightweight <strong>Retry Ingester</strong> picks up these
              messages and inserts them into a Redis ZSET (score ={" "}
              <code>scheduled_retry_at</code>).
            </li>
            <li>
              The same <strong>Scheduler leader</strong> (or a dedicated retry
              firehose) pops from this ZSET when the time arrives and
              republishes to run.
            </li>
          </ul>
          <h5 style={headingStyles}>Why this is better:</h5>
          <ul>
            <li>
              <strong>No threads sleeping for minutes</strong> – the retry
              mechanism becomes truly asynchronous.
            </li>
            <li>
              <strong>Exponentially increasing delays with jitter</strong>{" "}
              (e.g., 60s, 120s+random(0-30s), 240s+jitter) are simply different
              scores; the ZSET handles them uniformly.
            </li>
            <li>
              <strong>No thundering herd</strong> because the random jitter
              naturally spreads retry attempts across time.
            </li>
          </ul>
          <h2 style={headingStyles}>
            Priority Scheduling – Separate Kafka Topics
          </h2>
          <p>
            We create three run topics: <code>run_high</code>,{" "}
            <code>run_medium</code>, <code>run_low</code>.
          </p>
          <ul>
            <li>
              The <strong>Scheduler</strong> publishes to the appropriate topic
              based on job priority (1–10 mapped to three buckets).
            </li>
            <li>
              We allocate more consumer instances to the higher‑priority topics
              (e.g., 50:30:20 ratio), giving high‑priority jobs proportionally
              more execution capacity.
            </li>
            <li>
              This is simpler than implementing priority inside a single Kafka
              topic (which would require consumer‑side message buffering and
              reordering) and guarantees that a burst of low‑priority jobs never
              starves high‑priority ones.
            </li>
          </ul>
          <h3 style={headingStyles}>
            Critical Improvements Over the Baseline Design
          </h3>
          <p>
            The original design had a few gaps that would have caused trouble at
            scale. I’ve addressed them:
          </p>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Original Approach</th>
                <th style={tableCellStyles}>Improved Approach</th>
                <th style={tableCellStyles}>Why it matters</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  Watcher polls DB every 20s → up to 20s latency
                </td>
                <td style={tableCellStyles}>
                  Hybrid Redis ZSET + leader‑based real‑time pop (≤ 1s latency)
                </td>
                <td style={tableCellStyles}>
                  Meets ±2s SLA, even at peak load.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  Retry consumer sleeps for retry_delay
                </td>
                <td style={tableCellStyles}>
                  Retry events inserted into Redis ZSET and fired by Scheduler
                </td>
                <td style={tableCellStyles}>
                  No blocked threads, better scalability, graceful handling of
                  many retries.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  DAG dependency checked inside watcher
                </td>
                <td style={tableCellStyles}>
                  Separate Workflow Engine consuming <code>job.completed</code>{" "}
                  events
                </td>
                <td style={tableCellStyles}>
                  Decoupled logic, easier to extend (e.g., complex conditions,
                  parallel branches).
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  Redis used only for locks and heartbeats
                </td>
                <td style={tableCellStyles}>
                  Redis also used as a time‑ordered queue (ZSET) for upcoming
                  and retry jobs
                </td>
                <td style={tableCellStyles}>
                  Centralised, high‑performance timing without building a custom
                  time‑wheel.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>All jobs use same topic for run</td>
                <td style={tableCellStyles}>
                  Priority‑based partitioning into three run topics with
                  dedicated consumer groups
                </td>
                <td style={tableCellStyles}>
                  Effective prioritisation without complex consumer logic.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  No explicit monitoring of DAG progress
                </td>
                <td style={tableCellStyles}>
                  Workflow Engine exposes metrics per DAG (stuck, progress)
                </td>
                <td style={tableCellStyles}>
                  Faster debugging of complex workflows.
                </td>
              </tr>
            </tbody>
          </table>
          <h2 style={headingStyles}> Scaling & Performance</h2>
          <ul>
            <li>
              <strong>Scheduler:</strong> Only one leader at a time (via Redis
              lock), but the work is lightweight – it only needs to handle the
              ZSET and publish to Kafka. A single instance can manage 10k+ fires
              per second. The DB population query runs every 30s, selecting only
              jobs with <code>next_run_time</code> in the next 5 minutes,
              keeping the result set small.
            </li>
            <li>
              <strong>Executors:</strong> Stateless, horizontally scalable.
              Kafka consumer groups ensure each partition is consumed by one
              executor, and we can add more partitions if needed.
            </li>
            <li>
              <strong>Database:</strong>
              <ul>
                <li>
                  Index on <code>(next_run_time, status)</code> for fast
                  scheduler fetch.
                </li>
                <li>
                  Read replicas for dashboard and historical queries; write
                  master handles only real‑time updates.
                </li>
                <li>
                  Job run data older than X days is archived to S3, keeping the
                  active table lean.
                </li>
              </ul>
            </li>
            <li>
              <strong>Kafka:</strong> Partition count on run topics can be
              increased to match peak concurrency. Retention is 7 days to
              support backfill/replay.
            </li>
          </ul>
          <h5 style={headingStyles}>Peak capacity example:</h5>
          <ul>
            <li>
              1000 jobs/sec → ~5 Kafka partitions for run (with batching).
            </li>
            <li>
              1000 concurrent executions → 100 executor pods, each with 10
              worker threads.
            </li>
          </ul>
          <h2 style={headingStyles}>Risks & Mitigations</h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Risk</th>
                <th style={tableCellStyles}>Mitigation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Scheduler leader failure</strong>
                </td>
                <td style={tableCellStyles}>
                  Redis lock auto‑expires in 15s; another instance takes over,
                  repopulates ZSET from DB and resumes firing.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Redis ZSET lost (Redis cluster failure)</strong>
                </td>
                <td style={tableCellStyles}>
                  The Scheduler regularly persists the ZSET contents to DB
                  (every 5 min). On full Redis outage, it falls back to direct
                  DB polling every 5s until recovery.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>User job is not idempotent</strong>
                </td>
                <td style={tableCellStyles}>
                  Clear documentation, best‑practice examples, and a “test
                  idempotency” tool in the CLI. We provide the{" "}
                  <code>run_id</code> as an idempotency key.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>DAG cycles not caught</strong>
                </td>
                <td style={tableCellStyles}>
                  DFS cycle detection runs on job creation/update; the API
                  rejects invalid DAGs immediately.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Dead letter queue size explosion</strong>
                </td>
                <td style={tableCellStyles}>
                  Alert at &gt;100 messages; auto‑pause the job if it fails 10
                  times in a row.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  <strong>Executor crashes mid‑job</strong>
                </td>
                <td style={tableCellStyles}>
                  Heartbeat monitoring; jobs rescheduled as retries,
                  at‑least‑once ensures eventual completion.
                </td>
              </tr>
            </tbody>
          </table>
          <h2 style={headingStyles}>Conclusion</h2>
          <ul>
            <li>
              A <strong>hybrid scheduling model</strong> (DB for bulk discovery,
              Redis ZSET for micro‑second‑accurate firing) that guarantees
              &lt;2s latency.
            </li>
            <li>
              A clear separation of <strong>time‑based scheduling</strong> from{" "}
              <strong>workflow DAG resolution</strong>, making each component
              easier to reason about and scale independently.
            </li>
            <li>
              Consistent use of <strong>Redis ZSET</strong> as a universal
              timing primitive for both immediate scheduling and retry delays,
              eliminating blocking sleeps and thundering herds.
            </li>
          </ul>
        </>
      );
    },
  },
  "distributed-logging": {
    overview:
      "A centralized log management platform that ingests logs from thousands of services and agents, processes them in real time, makes them searchable within seconds, and archives them cost‑effectively. The design must handle 100K–1M logs/second, provide <5s end‑to‑end latency, and guarantee zero data loss while keeping operational complexity and costs under control. The solution uses a decoupled streaming architecture with Kafka as the durability buffer, Apache Flink for stream processing, Cassandra for durable time‑series storage, Elasticsearch for fast search, and S3 for cold archive. Every component choice is justified by the specific requirements of high‑throughput writes, low‑latency reads, and extreme durability.",
    functional: [
      "Real‑time and batch logs via FluentBit, OTEL, custom agents, over HTTP/gRPC",
      "Validate, normalize, enrich all logs to a standard JSON schema.",
      "Near real‑time dashboard (<5s), sub‑200ms search on recent data, live streaming over WebSocket.",
      "Pattern‑based, threshold, anomaly alerts with cooldown to prevent fatigue.",
    ],
    nfr: [
      {
        k: "Scale",
        v: "Millions of events/hour, petabytes annually; sustained 100K–1M logs/sec.",
      },
      {
        k: "Latency",
        v: "<5s end‑to‑end ingestion, <200ms hot search.",
      },
      {
        k: "Durability",
        v: "Zero data loss; replicated storage with S3 cold backup.",
      },
      {
        k: "Availability",
        v: "System should be always available for ingestion - 99.9% uptime",
      },
      {
        k: "Retention",
        v: "Hot 14 days, warm 45 days, cold unlimited; automated tiering.",
      },
      {
        k: "Consistency",
        v: "Eventual consistency acceptable (AP in CAP theorem)",
      },
    ],
    note: () => {
      return (
        <>
          <p>
            Key Simplification: A single Ingestion Service replaces the previous
            “File Ingestion Service” and “Agent Based Service”. It handles all
            protocols (HTTP, gRPC, batch) behind a unified API, reducing
            deployment complexity and ensuring consistent
            validation/rate‑limiting.
          </p>
          <h2 style={headingStyles}>Why Kafka as the First Buffer?</h2>
          <h4>Reasons:</h4>
          <ul>
            <li>
              <strong>Decoupling &amp; Back‑pressure:</strong> If downstream
              systems (Flink, ES) slow down, Kafka buffers millions of logs
              without data loss.
            </li>
            <li>
              <strong>Replayability:</strong> Any processing logic change or
              failure can be fixed by replaying from Kafka, meaning no data is
              discarded.
            </li>
            <li>
              <strong>Multiple Consumers:</strong> The same log stream feeds
              Cassandra, Elasticsearch, and the alert topic independently.
            </li>
            <li>
              <strong>Peak Absorption:</strong> Black‑Friday‑like bursts (1M
              msg/sec) are absorbed by Kafka, while downstream systems process
              at a steady 100K/sec.
            </li>
          </ul>
          <p>
            Simplification: Use managed Kafka (e.g., Confluent Cloud, MSK) to
            eliminate broker maintenance, auto‑scaling, and monitoring overhead.
          </p>
          <h2 style={headingStyles}>
            Why Apache Flink (not plain Kafka consumers)?
          </h2>
          <p>
            Flink provides event‑time processing, stateful operations, and
            exactly‑once guarantees essential for:
          </p>
          <ul>
            <li>
              <strong>Deduplication:</strong> Handled via 5‑minute tumbling
              windows using a RocksDB state backend.
            </li>
            <li>
              <strong>Watermarks:</strong> Manage out‑of‑order logs with a
              5‑minute delay to cover 99.9% of late arrivals.
            </li>
            <li>
              <strong>Multi‑sink routing:</strong> Routes data to Cassandra,
              Elasticsearch, and the alert topic in a single job while
              maintaining a consistent state.
            </li>
          </ul>
          <h2 style={headingStyles}>Why Cassandra for Durable Storage?</h2>
          <ul>
            <li>
              <strong>Write‑optimized:</strong> 10K+ writes/sec per node, ideal
              for append‑heavy log workloads.
            </li>
            <li>
              <strong>Time‑series model:</strong> Partition key (
              <code>service_name</code>, <code>log_date</code>) with clustering
              by timestamp <code>DESC</code> gives efficient range scans.
            </li>
            <li>
              <strong>TTL support:</strong> Automatic deletion after 14 days –
              no manual cleanup.
            </li>
            <li>
              <strong>Linear scalability:</strong> Just add nodes; no master
              bottleneck.
            </li>
          </ul>
          <p>
            Improvement: For warm tier (14–45 days) we keep Cassandra, but we
            could replace it with a columnar format in S3 queried via Athena,
            simplifying operations and reducing database size. We’ll evaluate
            cost/latency trade‑offs.
          </p>
          <h2 style={headingStyles}>Why Elasticsearch for Search?</h2>
          <ul>
            <li>
              <strong>Full‑text search:</strong> Enables full‑text search on log
              messages with keyword filters and date histograms.
            </li>
            <li>
              <strong>Query performance:</strong> Sub‑200ms queries on hot
              indices using an inverted index and query cache.
            </li>
            <li>
              <strong>Index Lifecycle Management (ILM):</strong> Automatically
              rolls over daily indices, moves them to warm nodes, and deletes
              them after 14 days for zero maintenance.
            </li>
          </ul>
          <h2 style={headingStyles}>Hot‑Warm‑Cold Tiering</h2>
          <p>This is the biggest cost saver (90% reduction for old data).</p>
          <ul>
            <li>
              <strong>Hot (0‑14d):</strong> Cassandra + Elasticsearch on SSD
              &rarr; fast writes &amp; reads.
            </li>
            <li>
              <strong>Warm (14‑45d):</strong> Cassandra only on HDD (or S3 +
              Athena) &rarr; slower, but cheaper.
            </li>
            <li>
              <strong>Cold (&gt;45d):</strong> S3 in Parquet with Snappy
              compression, queried by Athena &rarr; archival.
            </li>
          </ul>
          <p>
            Automated daily cron exports logs from Cassandra to S3 and enforces
            retention.
          </p>
          <h2 style={headingStyles}>Ingestion Flow – Latency Breakdown</h2>
          <p>
            We return 202 Accepted the moment the log is committed to Kafka
            (acks=all). The p95 end‑to‑end latency to Elasticsearch is ~850ms:
          </p>
          <ul>
            <li>
              <strong>Agent &rarr; API Gateway:</strong> 50ms
            </li>
            <li>
              <strong>Validation &rarr; Kafka publish:</strong> 100ms
            </li>
            <li>
              <strong>Kafka &rarr; Flink processing:</strong> 500ms
            </li>
            <li>
              <strong>Flink &rarr; Elasticsearch index:</strong> 200ms
            </li>
            <li>
              <strong>Total latency:</strong> Well within the 5s SLA.
            </li>
          </ul>
          <h2 style={headingStyles}>Alerting – Preventing Fatigue</h2>
          <ul>
            <li>
              <strong>Aggregation:</strong> Triggers on conditions like “
              <code>ERROR count &gt; 100 in 5 min</code>” instead of per‑event
              alerts.
            </li>
            <li>
              <strong>Cooldown:</strong> Silences the same matching condition
              for 10 minutes after firing.
            </li>
            <li>
              <strong>Severity routing:</strong> Routes by priority levels: P0
              issues page on‑call, P1 sends email and Slack notifications, P2
              posts to Slack only, and P3 goes to a daily digest.
            </li>
            <li>
              <strong>Deduplication:</strong> Uses a fingerprint hash (
              <code>service + error type</code>) to group related alerts
              together.
            </li>
          </ul>
          <h2 style={headingStyles}>Agent‑Side Optimizations</h2>
          <ul>
            <li>
              <strong>Batching:</strong> Groups 100 logs or applies a 10s
              window, reducing total API calls 100&times;.
            </li>
            <li>
              <strong>Sampling:</strong> Captures 10% of <code>DEBUG</code> logs
              and 100% of <code>ERROR</code> logs, yielding a 60% overall volume
              reduction.
            </li>
            <li>
              <strong>Local buffer:</strong> Maintains a 10MB disk buffer with a
              24‑hour retry window to eliminate data loss during network
              outages.
            </li>
          </ul>
          <h2 style={headingStyles}>Improvements to the Original Design</h2>
          <p>
            While the core design is solid, I recommend the following changes to
            simplify operations, increase resilience, and reduce custom code.
          </p>
          <ol>
            <li>
              <strong>Unified Ingestion Service:</strong> Merge File Ingestion
              and Agent Based Service into a single stateless service with
              pluggable protocol handlers. This reduces deployment artifacts and
              ensures consistent authentication, rate limiting, and schema
              validation.
            </li>
            <li>
              <strong>Schema Registry for Log Formats:</strong> Introduce a
              lightweight schema registry (or use the existing ClientDB) to
              version log schemas. Agents send <code>schema_version</code>, and
              Flink dynamically loads the appropriate parser. This allows safe
              evolution without breaking pipelines.
            </li>
            <li>
              <strong>Event‑Driven Alert Rule Updates:</strong> Instead of
              polling the AlertRule DB every 10 seconds, the Alert Service can
              subscribe to a Kafka topic of rule changes (CDC from PostgreSQL).
              This eliminates polling latency and makes rule updates instant.
            </li>
            <li>
              <strong>Automated Archival via Kafka Connect S3 Sink:</strong>{" "}
              Replace the custom Cron Service that manually queries Cassandra
              with a Kafka Connect S3 sink that continuously writes logs from a
              dedicated “archive” topic directly to S3 in Parquet. This reduces
              custom code, provides exactly‑once delivery to S3, and makes
              archive latency near real‑time.
            </li>
            <li>
              <strong>Elasticsearch Cluster Right‑Sizing:</strong> With daily
              index rollover and 14‑day retention, we should pre‑compute optimal
              shard counts (e.g., 10 primary shards per index) based on expected
              daily volume. Use auto‑scaling policies in managed ES to handle
              index bursts.
            </li>
            <li>
              <strong>Cost‑Allocation Tags &amp; Chargeback:</strong> Tag all
              resources (Kafka topics, ES indices, S3 prefixes) with{" "}
              <code>client_id</code>. This allows per‑customer cost reporting
              and supports a multi‑tenant billing model.
            </li>
            <li>
              <strong>Graceful Degradation UX:</strong> Clearly signal to users
              when ES is down and search is falling back to Cassandra (e.g.,
              “Limited search mode – some filters unavailable”). This maintains
              trust.
            </li>
          </ol>
          <h5 style={headingStyles}>
            “Why not just write directly to Elasticsearch?”
          </h5>
          <p>
            → Kafka buffer prevents data loss during ES outages and allows
            independent scaling of ingestion vs indexing. Direct writes would
            couple the agent’s success to ES availability, which is unacceptable
            at our durability requirements.
          </p>
          <h5 style={headingStyles}>
            “Isn’t Cassandra adding unnecessary complexity?”
          </h5>
          <p>
            → It is the only write‑optimised, horizontally scalable store that
            also supports TTL and efficient time‑range scans. For hot/warm tier,
            it provides a cost‑effective fallback when ES is unavailable and
            holds the authoritative copy of logs.
          </p>
          <h5 style={headingStyles}>“How do you ensure no data loss?”</h5>
          <p>
            → Multiple layers: agent disk buffer, Kafka RF=3 with acks=all,
            Flink checkpoints every 60s to S3, Cassandra QUORUM writes, and
            eventual S3 archive. The system guarantees at‑least‑once delivery;
            duplicates are handled by Flink’s deduplication.
          </p>
          <h5 style={headingStyles}>
            “What if we need to re‑process all logs after a bug?”
          </h5>
          <p>
            → Simply reset the Flink consumer group offset on the raw_logs topic
            and replay. Kafka retention is set long enough (e.g., 7 days) to
            allow full reprocessing.
          </p>
        </>
      );
    },
  },
  "url-shortener": {
    overview:
      "We're building a service that takes long URLs and creates short, unique links (like bit.ly/abc123). The core challenge: guarantee uniqueness while handling billions of redirects per day with sub-100ms latency.",
    functional: [
      "Create short URL from any long URL (auto-generated code)",
      "Optional custom alias, expiration date",
      "Redirect short URL → original (302 for analytics)",
      "Analytics (click count, geo, referrer, device) – eventually consistent",
    ],
    nfr: [
      {
        k: "Scale",
        v: "100M DAU, 1B stored URLs, 1B redirects/day (115K peak req/s)",
      },
      { k: "Redirect latency", v: "<100ms p99, cache-hit <2ms" },
      {
        k: "Availability",
        v: "99.99% – CAP: AP (availability >> strong consistency for analytics)",
      },
      { k: "Uniqueness", v: "	Absolutely no collisions on short codes" },
    ],
    note: () => {
      return (
        <>
          <ul>
            <li>
              CDN caches top-1000 redirects (edge nodes) – removes 80% of origin
              traffic.
            </li>
            <li>App servers are stateless, scale horizontally.</li>
            <li>
              Redis serves as both the redirect cache and the counter for ID
              generation.
            </li>
            <li>
              Database (PostgreSQL) is sharded on short_url hash; read replicas
              serve redirects.
            </li>
            <li>Kafka decouples analytics writes from the redirect path.</li>
          </ul>

          <h2>Core Design Decisions & Rationale</h2>

          <h3 style={headingStyles}>ID Generation – Atomic Counter + Base62</h3>
          <p>
            Why not Snowflake or hashing? We need the shortest possible URLs
            (6–7 chars) for best user experience and maximum space. A hash-based
            approach (SHA-1) introduces collision retry logic and deterministic
            deduplication overhead – complexity we want to avoid. Snowflake IDs
            (64-bit) produce 10–11 characters after Base62 – too long for a URL
            shortener.
          </p>

          <p>
            <strong>Our approach:</strong>
          </p>
          <ul>
            <li>
              Use a centralised, highly available atomic counter powered by
              Redis (or a dedicated counter service).
            </li>
            <li>
              Redis INCR is atomic, in-memory, and single-threaded → no
              collisions, ever.
            </li>
            <li>
              Throughput: a single Redis node handles &gt;100K ops/s, far beyond
              our creation rate (~10K creates/s peak).
            </li>
            <li>
              For high availability we deploy Redis Sentinel (auto-failover)
              with AOF persistence to disk. This is simpler to operate than a
              Zookeeper ensemble.
            </li>
            <li>
              The counter value is Base62-encoded ([0-9a-zA-Z]) → 6 characters
              for up to 56 billion URLs; 7 characters for 3.5 trillion.
            </li>
            <li>
              We start at a large random offset (e.g., 1 billion) so all short
              codes have uniform length.
            </li>
            <li>
              Improvement: Pre-generate a pool of short codes during low-traffic
              periods and store them in Redis (list). At creation time just pop
              one – zero counter latency. The pool is replenished
              asynchronously.
            </li>
          </ul>

          <h3 style={headingStyles}>
            Redirect Flow – Cache-First with Bloom Filter
          </h3>
          <p>Client hits GET /bit.ly/abc123.</p>
          <ul>
            <li>
              Bloom filter check (5 MB, 1% false-positive rate) – if definitely
              absent, return 404 instantly.
            </li>
            <li>
              Redis cache lookup (key url:abc123) – 90%+ hit rate, &lt;1 ms
              response.
            </li>
            <li>
              On cache miss → query read-replica DB (indexed on short_url) →
              populate cache (TTL 24h) → return 302 redirect.
            </li>
            <li>
              Write-through on creation: after DB insert, immediately cache the
              mapping.
            </li>
            <li>
              Why 302 redirect? Ensures every click passes through our servers,
              enabling click analytics. (301 would let browsers cache the
              redirect and skip us.)
            </li>
          </ul>

          <h3 style={headingStyles}>
            Database Design – Sharded by Short URL Hash
          </h3>
          <p>Table urls:</p>
          <pre
            style={{
              background: "#f8f9fa",
              color: "#212529",
              fontFamily: "monospace",
              padding: "20px",
              borderRadius: "8px",
              border: "1px solid #dee2e6",
              whiteSpace: "pre",
            }}
          >
            <span style={{ color: "#0066cc" }}>short_url</span>{" "}
            <span style={{ color: "#009999" }}>VARCHAR(10)</span>{" "}
            <span style={{ color: "#cc0066" }}>PRIMARY KEY</span>
            {"\n"}
            <span style={{ color: "#0066cc" }}>long_url</span>{" "}
            <span style={{ color: "#009999" }}>TEXT</span>{" "}
            <span style={{ color: "#cc0066" }}>NOT NULL</span>
            {"\n"}
            <span style={{ color: "#0066cc" }}>user_id</span>{" "}
            <span style={{ color: "#009999" }}>UUID</span>{" "}
            <span style={{ color: "#666666" }}>(nullable)</span>
            {"\n"}
            <span style={{ color: "#0066cc" }}>created_at</span>{" "}
            <span style={{ color: "#009999" }}>TIMESTAMPTZ</span>
            {"\n"}
            <span style={{ color: "#0066cc" }}>expires_at</span>{" "}
            <span style={{ color: "#009999" }}>TIMESTAMPTZ</span>
            {"\n"}
            <span style={{ color: "#0066cc" }}>is_custom</span>{" "}
            <span style={{ color: "#009999" }}>BOOLEAN</span>
            {"\n"}
            <span style={{ color: "#0066cc" }}>click_count</span>{" "}
            <span style={{ color: "#009999" }}>BIGINT</span>{" "}
            <span style={{ color: "#666666" }}>(updated async)</span>
          </pre>
          <ul>
            <li>
              Sharding key: hash(short_url) % 10 → each shard holds ~100M URLs.
            </li>
            <li>
              Read replicas: 1 master (writes) + 5 replicas (redirect reads) –
              handles 115K queries/s.
            </li>
            <li>
              UNIQUE constraint on short_url is the final safety net; impossible
              in practice because the counter guarantees uniqueness.
            </li>
          </ul>

          <h3 style={headingStyles}>Custom URLs & Expiration</h3>
          <ul>
            <li>
              Custom aliases are stored alongside auto-generated ones, but we
              prefix them internally (c:mywork) to avoid namespace collisions
              with the numeric counter space.
            </li>
            <li>
              Expiration: expires_at column. Redirect checks expires_at &lt;
              NOW() → returns 410 Gone.
            </li>
            <li>
              A daily cron job purges expired mappings older than 30 days and
              invalidates the corresponding cache keys.
            </li>
          </ul>

          <h3 style={headingStyles}>Analytics – Async, Event-Driven</h3>
          <p>
            Redirect events are published to Kafka (fire-and-forget, &lt;0.1 ms
            overhead). Consumers aggregate click data into:
          </p>
          <ul>
            <li>
              ClickHouse (or PostgreSQL with monthly partitioning) for dashboard
              queries.
            </li>
            <li>
              Redis counters for real-time click_count (HyperLogLog for unique
              visitors).
            </li>
          </ul>
          <p>
            This keeps the redirect path blazing fast and allows eventual
            consistency for analytics.
          </p>

          <h3 style={headingStyles}>Security & Abuse Prevention</h3>
          <ul>
            <li>
              Rate limiting: Redis-based, 100 creates/hour per IP, 1000/day for
              logged-in users.
            </li>
            <li>CAPTCHA (reCAPTCHA v3) triggered if &gt;10 creates/minute.</li>
            <li>
              Malicious URL check: Google Safe Browsing API + phishing pattern
              detection (edit distance on popular domains).
            </li>
            <li>
              Input validation: only http(s)://, max 2048 chars; reject
              javascript:, data:, file: schemes.
            </li>
          </ul>

          <h2 style={headingStyles}>Service Breakdown</h2>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 14,
              margin: "16px 0",
            }}
          >
            <thead>
              <tr>
                <th style={tableCellStyles}>Service</th>
                <th style={tableCellStyles}>Responsibility</th>
                <th style={tableCellStyles}>Why Separate?</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>URL Service</td>
                <td style={tableCellStyles}>
                  Create short URLs, validate custom aliases, check malicious
                  links, manage expiration
                </td>
                <td style={tableCellStyles}>
                  Write-heavy, CPU-bound (Base62 encoding, Safe Browsing API
                  calls). Scale independently based on creation rate (~10K req/s
                  peak)
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Redirect Service</td>
                <td style={tableCellStyles}>
                  Resolve short code → long URL, handle 301/302, check
                  expiration
                </td>
                <td style={tableCellStyles}>
                  Read-heavy, I/O-bound (Redis lookups). Scale aggressively for
                  100K+ req/s. Stateless — easy horizontal scaling
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>User Service</td>
                <td style={tableCellStyles}>
                  Authentication (OAuth), API key management, user quotas,
                  user-specific URL listing
                </td>
                <td style={tableCellStyles}>
                  Different scaling profile (low traffic), separate DB for user
                  data, security isolation
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Analytics Service</td>
                <td style={tableCellStyles}>
                  Consume Kafka events, aggregate click data, serve dashboard
                  queries
                </td>
                <td style={tableCellStyles}>
                  Async, CPU/memory-heavy (aggregations). Can lag behind without
                  affecting redirects. Separate DB (ClickHouse) for time-series
                  queries
                </td>
              </tr>
            </tbody>
          </table>

          <h2 style={headingStyles}>Deployment & Scaling Strategy</h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Service</th>
                <th style={tableCellStyles}>Instances</th>
                <th style={tableCellStyles}>Scaling Trigger</th>
                <th style={tableCellStyles}>Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>URL Service</td>
                <td style={tableCellStyles}>5–10 pods</td>
                <td style={tableCellStyles}>CPU &gt; 70%</td>
                <td style={tableCellStyles}>
                  Lower traffic, CPU-bound (encoding + validation)
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Redirect Service</td>
                <td style={tableCellStyles}>50–100 pods</td>
                <td style={tableCellStyles}>Requests/sec &gt; 1000 per pod</td>
                <td style={tableCellStyles}>
                  Stateless, I/O-bound (Redis/DB). Primary scaling target
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>User Service</td>
                <td style={tableCellStyles}>2–3 pods</td>
                <td style={tableCellStyles}>CPU &gt; 60%</td>
                <td style={tableCellStyles}>
                  Low traffic, separate user DB for security
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Analytics Service</td>
                <td style={tableCellStyles}>3–5 pods</td>
                <td style={tableCellStyles}>Kafka lag &gt; 1000 messages</td>
                <td style={tableCellStyles}>
                  Async consumers, can scale independently
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>API Gateway</td>
                <td style={tableCellStyles}>5–10 pods</td>
                <td style={tableCellStyles}>Requests/sec</td>
                <td style={tableCellStyles}>
                  Thin routing + rate limiting layer
                </td>
              </tr>
            </tbody>
          </table>

          <h2>Performance Numbers at Scale</h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={tableCellStyles}>Metric</th>
                <th style={tableCellStyles}>Value</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>Redirect latency (cache hit)</td>
                <td style={tableCellStyles}>&lt;2 ms</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Redirect latency (cache miss)</td>
                <td style={tableCellStyles}>~40 ms (DB replica)</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Cache hit rate</td>
                <td style={tableCellStyles}>90%+</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>ID generation (Redis INCR)</td>
                <td style={tableCellStyles}>&lt;1 ms</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Storage (1B URLs)</td>
                <td style={tableCellStyles}>~600 GB (sharded)</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Analytics storage (90 days)</td>
                <td style={tableCellStyles}>~18 TB (archived to S3)</td>
              </tr>
            </tbody>
          </table>

          <h2 style={headingStyles}>Why This Design Is Simple & Robust</h2>
          <ul>
            <li>
              Single source of truth for IDs – Redis counter eliminates all
              collision complexities.
            </li>
            <li>
              Stateless app servers – easy horizontal scaling, no sticky
              sessions.
            </li>
            <li>
              Separation of concerns – cache for speed, DB for durability, Kafka
              for async analytics.
            </li>
            <li>
              Every component is battle-tested: Redis, PostgreSQL, Kafka, CDN –
              no home-grown coordination systems.
            </li>
            <li>
              Graceful degradation: if Redis is down, we fall back to DB
              (slightly slower); if Kafka is down, we lose analytics temporarily
              but redirects still work.
            </li>
          </ul>
        </>
      );
    },
  },
  "ticket-booking-system": {
    overview:
      "We’re building a high‑scale event ticketing platform for 100 M daily active users that combines fast, eventually‑consistent search with a bulletproof, CP‑oriented booking path to guarantee zero double‑bookings. A search service backed by Elasticsearch and kept fresh via a Cassandra‑to‑Kafka CDC pipeline handles the heavy read traffic, while the booking service uses a layered Redis‑distributed‑lock + PostgreSQL‑pessimistic‑lock pattern to atomically hold and confirm seats under massive concurrent spikes. During on‑sale events, a reservation queue absorbs flash traffic, preserving database stability and giving users an honest wait time. Idempotent payments, automatic hold expiry via Redis TTL, and asynchronous notification flows ensure a smooth user experience from discovery to a QR‑code‑verified venue entry.",
    functional: [
      "User should be able to search a event based on some title, location and date",
      "User should be able to view the details of the events(seat, description, metadata etc)",
      "User should be able to do a booking for the event",
    ],
    nfr: [
      {
        k: "Scale",
        v: "100M DAU, read-heavy (90% search/browse), massive write spikes during on‑sale events (Marvel premieres, Taylor Swift concerts)",
      },
      {
        k: "Latency",
        v: "Search < 200ms; booking correctness over raw speed (CP over AP for seat inventory).",
      },
      {
        k: "Hard Consistency:",
        v: "Zero double‑bookings – a seat for a specific showtime must never be sold twice, even under 1000 concurrent requests.",
      },
      {
        k: "User Experience",
        v: "Smooth search, 15‑minute holds, idempotent payment, instant confirmation with QR code, and notifications.",
      },
    ],
    note: () => {
      const tableCellStyles = {
        padding: "10px 12px",
        border: "1px solid #e5e7eb",
      };

      return (
        <>
          <h2>High-Level Goals &amp; Constraints</h2>

          <ul>
            <li>
              <strong>Scale:</strong> 100M DAU, read-heavy (90% search/browse),
              massive write spikes during on-sale events (Marvel premieres,
              Taylor Swift concerts).
            </li>
            <li>
              <strong>Latency:</strong> Search &lt; 200ms; booking correctness
              over raw speed (CP over AP for seat inventory).
            </li>
            <li>
              <strong>Hard Consistency:</strong> Zero double-bookings – a seat
              for a specific showtime must never be sold twice, even under 1000
              concurrent requests.
            </li>
            <li>
              <strong>User Experience:</strong> Smooth search, 15-minute holds,
              idempotent payment, instant confirmation with QR code, and
              notifications.
            </li>
          </ul>

          <h2>Service Landscape &amp; Data Stores</h2>

          <p>
            I've split the system into domain-aligned services, each owning its
            data. This gives us independent scaling, fault isolation, and clear
            teams.
          </p>

          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 14,
              margin: "16px 0",
            }}
          >
            <thead>
              <tr>
                <th style={tableCellStyles}>Service</th>
                <th style={tableCellStyles}>Primary Store</th>
                <th style={tableCellStyles}>Purpose</th>
                <th style={tableCellStyles}>Why This Store?</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>Search Service</td>
                <td style={tableCellStyles}>Elasticsearch</td>
                <td style={tableCellStyles}>
                  Fast, full-text &amp; location-based event search.
                </td>
                <td style={tableCellStyles}>
                  &lt;10ms query performance, geospatial natively, scales
                  horizontally.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Event Service</td>
                <td style={tableCellStyles}>Cassandra</td>
                <td style={tableCellStyles}>
                  Source of truth for events, venues, showtimes.
                </td>
                <td style={tableCellStyles}>
                  High write throughput for event creation, multi-region
                  replication, CDC-ready commitlog.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Booking Service</td>
                <td style={tableCellStyles}>MySQL/PostgreSQL + Redis</td>
                <td style={tableCellStyles}>
                  Seat holds, bookings, payments orchestration.
                </td>
                <td style={tableCellStyles}>
                  ACID transactions for consistency, row-level locking; Redis
                  for ultra-fast distributed locks and hold caching.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Payment Gateway</td>
                <td style={tableCellStyles}>External (Stripe)</td>
                <td style={tableCellStyles}>Process and tokenize payments.</td>
                <td style={tableCellStyles}>
                  PCI-DSS compliance, idempotency API built-in.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Notification Service</td>
                <td style={tableCellStyles}>Kafka Consumers</td>
                <td style={tableCellStyles}>
                  Send email/SMS confirmations, invoices.
                </td>
                <td style={tableCellStyles}>
                  Asynchronous, decoupled from critical booking path.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>CDC Pipeline</td>
                <td style={tableCellStyles}>
                  Cassandra → Kafka → Elasticsearch
                </td>
                <td style={tableCellStyles}>Keep search index in sync.</td>
                <td style={tableCellStyles}>
                  Eventual consistency acceptable for search; avoids dual-writes
                  and tight coupling.
                </td>
              </tr>
            </tbody>
          </table>

          <p>
            <strong>Why separate Search from Event?</strong> Search is
            read-heavy and needs its own indexing engine; the event catalog is
            write-heavy and must be always available. A CDC pipeline keeps the
            two in sync with ~1–2s lag, which is fine for search.
          </p>

          <h2 style={headingStyles}>Core Workflows (Simplified)</h2>

          <h3 style={headingStyles}>Search &amp; Browse</h3>

          <p>
            GET /v1/search?... → API Gateway → Search Service queries
            Elasticsearch with filters and geolocation. Results cached in Redis
            (TTL 10 min). Latency &lt; 30ms typical, &lt; 200ms P99.
          </p>

          <h3 style={headingStyles}>Seat Map &amp; Hold (Critical Path)</h3>

          <ul>
            <li>User selects seats → POST /v1/booking/reserve.</li>

            <li>
              <strong>Fast lock gate:</strong> For each seat, Redis SETNX with a
              30-second TTL. If any lock fails → immediate rejection (“seat
              being held by another user”). This rejects 99% of conflicting
              requests in &lt;5ms.
            </li>

            <li>
              <strong>ACID check:</strong> Only the winner proceeds to the
              database. The Booking Service opens a transaction and runs SELECT
              ... FOR UPDATE on the chosen seats. – this provides absolute
              isolation.
            </li>

            <li>
              Validate all seats are still AVAILABLE; if not, rollback, release
              Redis locks, and return “no longer available”.
            </li>

            <li>
              Create hold atomically: INSERT into seat_holds UPDATE seats to
              HELD COMMIT Release Redis locks.
            </li>

            <li>
              Hold stored in both DB (source of truth) and Redis (fast reads)
              with a 15-minute TTL. Response includes hold_id and expiry.
            </li>
          </ul>

          <h3 style={headingStyles}>Confirm Booking &amp; Payment</h3>

          <ul>
            <li>POST /v1/booking/confirm (idempotency key = hold_id).</li>

            <li>
              Booking Service verifies hold still valid (in DB), processes
              payment via Stripe using the same idempotency key to prevent
              double charges.
            </li>

            <li>
              On success (webhook or API callback), a transaction: Moves seats
              from HELD → BOOKED Creates booking record Removes Redis hold
            </li>

            <li>
              Kafka event <code>booking.confirmed</code> triggers: QR generation
              Email delivery SMS notifications
            </li>
          </ul>

          <h3 style={headingStyles}>Hold Expiry &amp; Cleanup</h3>

          <ul>
            <li>Redis TTL automatically evicts expired holds.</li>

            <li>
              DB sweeper runs every 60 seconds, finds expired holds in{" "}
              <code>seat_holds</code> still marked as PENDING, and releases
              seats inside a transaction.
            </li>

            <li>
              This keeps the database consistent with Redis. A 1–2 minute lag is
              acceptable because users see expiry instantly from Redis.
            </li>
          </ul>

          <h2 style={headingStyles}>Double-Booking Prevention</h2>

          <p>
            This is the heart of the design. Two layers are needed because
            neither alone is sufficient.
          </p>

          <ul>
            <li>
              {" "}
              <b>Redis Distributed Lock (SETNX)</b>: Ultra-fast (&lt;10ms).
              Rejects hundreds of competing requests for the same seats. Reduces
              database contention dramatically. Not sufficient alone because
              network partitions and crashes can still create race conditions.
            </li>

            <li>
              <b>Database Pessimistic Lock (SELECT ... FOR UPDATE)</b>: Provides
              absolute consistency within an ACID transaction. Prevents phantom
              reads and conflicting updates. Acts as the final source of truth.
              Too expensive to handle every competing request directly.
            </li>
          </ul>

          <p>
            Combining them gives us: speed for the 99% that lose, and
            bulletproof consistency for the one that wins. The Redis lock TTL
            (30s) ensures auto‑release if the booking service crashes,
            preventing deadlocks. Why not just DB unique constraints? A seat can
            be repeatedly held and released; constraints can’t enforce the state
            machine “AVAILABLE → HELD → BOOKED” with expirations while
            maintaining correctness under concurrency. The transaction with FOR
            UPDATE is more precise.
          </p>

          <p>
            <strong>Why not only use DB unique constraints?</strong> A seat can
            move through AVAILABLE → HELD → BOOKED multiple times. Unique
            constraints cannot model this state machine with expirations and
            concurrency guarantees as precisely as transactional locking.
          </p>

          <h2 style={headingStyles}>Consistency &amp; CAP Trade-Offs</h2>

          <ul>
            <li>
              <strong> Seat booking –</strong> CP (Consistency + Partition
              tolerance): We sacrifice availability during a DB primary failure
              – bookings are paused but never incorrect. The idempotency and DB
              failover (promote sync replica &lt;2 min) keep the window small.
            </li>
            <li>
              <strong>Search – AP (Availability + Partition tolerance):</strong>{" "}
              Elasticsearch index may be a second behind Cassandra, but search
              is still available. CDC via Kafka guarantees eventual consistency.
            </li>
          </ul>

          <h2 style={headingStyles}>Scaling Strategy for Traffic Spikes</h2>

          <p>
            During a Marvel premiere we expect 1M+ concurrent users and 1000
            bookings/sec.
          </p>

          <ul>
            <li>
              <strong>Read scaling:</strong> Elasticsearch and read‑replica DBs
              serve searches and seat map views. Redis caches seat maps with a
              30‑second TTL, absorbing 95% of DB reads.
            </li>
            <li>
              <strong>Write throttling:</strong> For ultra‑hot shows, I
              recommend introducing a reservation queue (Kafka topic
              seat_reservation.requests). This turns a flash‑mob of 10K
              concurrent reserve calls into a steady stream processed at
              500‑1000/sec, preventing DB collapse. Users are shown a queue
              position (e.g., “#523, ~2 min wait”). This is the biggest
              improvement I’d make to the current design.
            </li>
            <li>
              <strong>Rate limiting:</strong> 3 hold attempts per user per 10
              minutes, plus CAPTCHA and device fingerprinting to block bots.
            </li>
            <li>
              <strong>Auto‑scaling:</strong> API servers scale 5x before a known
              sale, using CPU and queue depth triggers.
            </li>
          </ul>

          <h2 style={headingStyles}>Recommended Improvements</h2>

          <ul>
            <li>
              <strong>Queue‑Based Reservation for High‑Demand:</strong> Instead
              of hitting the Booking Service directly, funnel reservation
              requests through a Kafka topic during onsale events. This gives us
              a built‑in buffer, smooths load, and allows us to show honest
              wait‑times. Workers process the queue with the same Redis+DB
              logic.
            </li>
            <li>
              <strong>Saga Pattern for Payment Confirmation: </strong>
              In the unlikely event that the database fails after payment
              succeeds but before the booking is written, we need a compensating
              transaction. I propose a lightweight saga:
              <ul style={{ marginLeft: "30px" }}>
                <li>
                  Store a pending payment record with idempotency key in a
                  dedicated table.
                </li>
                <li>
                  A reconciliation job matches successful payments without
                  bookings and either completes the booking (if seats still
                  available) or auto‑refunds. This eliminates manual
                  intervention.
                </li>
              </ul>
            </li>
            <li>
              <strong>Circuit Breaker for Payment Gateway: </strong>
              Wrap Stripe calls in a circuit breaker – if the gateway slows or
              errors, we can fail‑fast and surface a clear “retry” message
              instead of blocking threads.
            </li>
            <li>
              <strong>Enhanced Idempotency Store</strong>: Move idempotency keys
              to a distributed, highly available store (e.g., Redis Cluster with
              persistence) so that even if the Booking Service instance crashes,
              retries with the same key are handled correctly without DB
              roundtrips.
            </li>
            <li>
              <strong>Multi‑Region Active‑Active for Search: </strong>
              Elasticsearch can be deployed in multiple regions with a global
              load balancer, giving lower latency to worldwide users. Eventual
              consistency across regions is fine.
            </li>
            <li>
              <strong>Pre‑warming and Simulated Load Testing: </strong>
              Automated pre‑sale warm‑up: generate seat data, pre‑load Redis,
              scale up. Regular chaos‑engineering drills (database failover,
              Redis crash) will validate our recovery paths.
            </li>
          </ul>

          <h2 style={headingStyles}>Key Metrics</h2>

          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 14,
              margin: "16px 0",
            }}
          >
            <thead>
              <tr>
                <th style={tableCellStyles}>Metric</th>
                <th style={tableCellStyles}>Target</th>
                <th style={tableCellStyles}>Why It Matters</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={tableCellStyles}>Search P99 Latency</td>
                <td style={tableCellStyles}>&lt; 200ms</td>
                <td style={tableCellStyles}>
                  Keeps browsing fast and engaging.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Hold Creation P95</td>
                <td style={tableCellStyles}>&lt; 100ms</td>
                <td style={tableCellStyles}>Reduces user abandonment.</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Double-Booking Rate</td>
                <td style={tableCellStyles}>0</td>
                <td style={tableCellStyles}>
                  Business-critical correctness metric.
                </td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Hold Abandonment</td>
                <td style={tableCellStyles}>30–40%</td>
                <td style={tableCellStyles}>Typical industry benchmark.</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>
                  Booking Availability During Failover
                </td>
                <td style={tableCellStyles}>&lt; 3 Minutes</td>
                <td style={tableCellStyles}>Acceptable CP trade-off.</td>
              </tr>
              <tr>
                <td style={tableCellStyles}>Peak Ticket Throughput</td>
                <td style={tableCellStyles}>1000 Bookings/Sec</td>
                <td style={tableCellStyles}>
                  Supports blockbuster releases and major events.
                </td>
              </tr>
            </tbody>
          </table>

          <h2 style={headingStyles}>Conclusion</h2>

          <ul>
            <li>
              <b>Zero double bookings</b> through Redis + database two-layer
              locking.
            </li>
            <li>
              <b>Fast search</b> powered by Elasticsearch and CDC
              synchronization.
            </li>
            <li>
              <b>Resilient spike handling</b> through caching, read replicas,
              and reservation queues.
            </li>
            <li>
              <b>Independent service boundaries</b> that scale and evolve
              separately.
            </li>
            <li>
              <b>Operational confidence</b> through strong consistency,
              observability, and fault tolerance.
            </li>
          </ul>
        </>
      );
    },
  },

  "video-streaming": {
    overview:
      "production-ready architecture for a video streaming service serving 200M users, 20M DAU, with adaptive 4K streaming, content search, and subscription management. We’ve intentionally streamlined the design, highlighting only the critical components, the rationale behind each choice, and how we’ll deploy and scale cost‑effectively.",
    functional: [
      "User accounts & subscriptions (register, login, plan management)",
      "Full‑text video search (title, actors, genre)",
      "Adaptive streaming from 360p to 4K on any device",
      "Smooth playback with minimal buffering (<2‑3 s start, <0.5% rebuffering)",
      "Creator uploads with metadata, automatic multi‑resolution transcoding",
    ],
    nfr: [
      {
        k: "Scale",
        v: "20M daily active streamers, 10k hours of video, 400 TB total storage, 180 PB/day traffic",
      },
      {
        k: "CAP",
        v: "Availability >> Consistency for metadata; strong consistency only for payments/subscriptions",
      },
      {
        k: "Video latency: ",
        v: "<50 ms from nearest CDN edge, adaptive bitrate via HLS/DASH",
      },
    ],
    note: () => {
      return (
        <>
          <ul>
            <li>
              <strong>API Gateway:</strong> Handles TLS termination, auth, rate
              limiting, and routes requests.
            </li>
            <li>
              <strong>User Service:</strong> Manages profiles, authentication
              (bcrypt), and subscription lifecycle.
            </li>
            <li>
              <strong>Search Service:</strong> Queries Elasticsearch for text +
              filters (genre, language).
            </li>
            <li>
              <strong>Play Service:</strong> Validates subscription, generates
              signed CDN manifest URLs, tracks watch progress.
            </li>
            <li>
              <strong>Upload Service:</strong> Creator-side API. Accepts raw
              files (multipart to S3) and metadata; emits event video.uploaded.
            </li>
            <li>
              <strong>Transcoding Pipeline (async):</strong> Listens to upload
              events, transcodes to 5 resolutions (360p–4K), creates 10-sec
              segments and HLS/DASH manifests, stores to S3, updates metadata
              and search index via Kafka.
            </li>
          </ul>
          <h3 style={headingStyles}> Key Data Flows (Simplified)</h3>

          <h4 style={headingStyles}>Upload & Transcode</h4>
          <ol>
            <li>
              Creator uploads raw 4K file via Upload Service → S3
              (videos-raw/&#123;id&#125;/original.mp4), metadata → PostgreSQL.
            </li>
            <li>
              On completion, S3 triggers event → SQS → Transcoding workers
            </li>
            <li>
              Workers (FFmpeg/MediaConvert) produce segments for
              360p/480p/720p/1080p/4K in parallel, upload to
              videos-processed/&#123;id&rbrace;/&#125;res&rbrace;/, generate
              master .m3u8 / .mpd.
            </li>
            <li>
              Update PostgreSQL → processing_status = COMPLETED. Emit
              video.transcoded → search index updated.
            </li>
          </ol>

          <h4 style={headingStyles}>Search & Discovery</h4>
          <ul>
            <li>Metadata changes streamed via CDC to Elasticsearch.</li>
            <li>
              Search query GET /v1/videos/search?q=Inception&genre=Sci-Fi → ES
              multi_match with filters → returns &#123;video_id, title,
              thumbnail, duration&#125;.
            </li>
            <li>Hot queries cached in Redis (TTL 10 min).</li>
          </ul>

          <h4 style={headingStyles}>Playback & Adaptive Streaming</h4>
          <ul>
            <li>
              User hits Play → Play Service checks subscription (PostgreSQL) and
              device limit (Redis), generates a CloudFront signed URL for the
              master manifest, returns it.
            </li>
            <li>
              Client player (exo/hls.js/dash.js) fetches manifest, measures
              bandwidth, selects initial quality.
            </li>
            <li>
              Player requests segment_001.ts from CDN. CDN serves from edge
              cache (95% hit) or fetches from regional S3 origin.
            </li>
            <li>
              Every 10 s, client sends heartbeat → Redis
              watch_progress:&#123;user&#125;:&#123;video&#125; (TTL 7 d). A
              background job syncs to Cassandra every 60 s for permanent history
              and analytics.
            </li>
          </ul>

          <h3 style={headingStyles}> Why We Chose Each Approach</h3>

          <h4 style={headingStyles}>Adaptive streaming (HLS + DASH)</h4>
          <ul>
            <li>
              Only way to deliver uninterrupted playback under fluctuating
              network. We serve both formats: HLS for Apple devices, DASH for
              all others.
            </li>
            <li>
              Segments are 10-sec and aligned on keyframes, enabling seamless
              switching between resolutions.
            </li>
          </ul>

          <h4 style={headingStyles}>Event-driven transcoding</h4>
          <ul>
            <li>
              Uploads are asynchronous. A queue (SQS/Kafka) decouples the upload
              API from heavy GPU processing.
            </li>
            <li>
              Workers scale automatically based on queue depth, using spot
              instances to cut cost by ~70%. The job is idempotent—interruptions
              just restart from checkpoint.
            </li>
          </ul>

          <h4 style={headingStyles}>CDN with multi-tier caching</h4>
          <ul>
            <li>
              CloudFront edges (200+ PoPs) serve segments with &lt;50 ms
              latency. An Origin Shield layer reduces S3 requests by 90%.
            </li>
            <li>
              Signed URLs expire after 4 h, preventing hotlinking and ensuring
              only paying users can stream.
            </li>
          </ul>

          <h4 style={headingStyles}>Search – Elasticsearch</h4>
          <ul>
            <li>
              Full-text search with faceted filters (genre, language) returns
              results in &lt;100 ms.
            </li>
            <li>
              Index is kept up-to-date via Kafka CDC from PostgreSQL. Popular
              results are cached in Redis.
            </li>
          </ul>

          <h4 style={headingStyles}>Watch progress – Redis + Cassandra</h4>
          <ul>
            <li>
              Redis handles 2M writes/sec with sub-millisecond latency, crucial
              for real-time resume.
            </li>
            <li>
              Batch sync to Cassandra provides durable, sharded storage for
              analytics and ML, without overloading transactional databases.
            </li>
          </ul>

          <h4 style={headingStyles}>
            Payments – strong consistency via PostgreSQL
          </h4>
          <ul>
            <li>
              Subscriptions require ACID transactions (plan activation, payment
              confirmation). PostgreSQL handles this simply and reliably; no
              distributed saga needed for payment.
            </li>
          </ul>

          <h3 style={headingStyles}>Deployment & Scaling Strategy</h3>
          <ul>
            <li>
              Multi-region active-hot: Primary in us-east-1, hot standby in
              us-west-2. S3 cross-region replication keeps video assets in sync.
              Route53 health checks automatically failover DNS in ~5 min.
            </li>
            <li>
              Auto-scaling groups: API and worker services scale based on
              CPU/queue depth. Minimum 10% pre-warmed in failover region.
            </li>
            <li>
              Database: PostgreSQL with streaming replication (RPO &lt;5 s);
              Redis Sentinel for HA; Cassandra multi-DC with LOCAL_QUORUM.
            </li>
            <li>
              <strong>Cost awareness:</strong>
            </li>
            <ul>
              <li>
                CDN bandwidth (~$32M/month after volume discounts) is the
                largest line item; we aggressively pre-warm caches for new
                releases and tier storage (Standard → IA → Glacier) to cut
                storage cost by 55%.
              </li>
              <li>
                Transcoding uses spot instances and smart resolution selection
                (only blockbusters get 4K) to keep monthly compute under $20K.
              </li>
            </ul>
          </ul>

          <h3 style={headingStyles}>
            Recommended Improvements (Not Yet in Scope)
          </h3>
          <ul>
            <li>
              <strong>Lazy transcoding:</strong> Only transcode the
              most-requested resolutions (e.g., 1080p, 720p) immediately;
              generate 4K on-demand for the &lt;1% who request it. Cuts
              transcoding time & storage by ~40%.
            </li>
            <li>
              <strong>AV1 encoding:</strong> AV1 offers 30% better compression
              than HEVC. As client support grows, serve AV1 to reduce CDN and
              storage costs further. Could be implemented as a pilot on popular
              titles.
            </li>
            <li>
              <strong>Unified DRM abstraction:</strong> Currently DRM is a
              separate add-on. Implement a multi-DRM service (Widevine,
              FairPlay, PlayReady) behind a common API, making it a simple
              "license server" flag for any content.
            </li>
            <li>
              <strong>GraphQL gateway for metadata:</strong> Instead of multiple
              REST endpoints for video details, a single /graphql endpoint would
              reduce over-fetching on mobile clients and simplify front-end
              development.
            </li>
            <li>
              <strong>Smart pre-fetching:</strong> For series bingers, pre-load
              the first 2 segments of the next episode to make "skip intro →
              next episode" feel instant.
            </li>
          </ul>
        </>
      );
    },
  },
  "hotel-booking": {
    overview:
      "A global hotel booking platform supporting 50M users, 1M hotels, and 100M daily searches, with strong guarantees where it matters.",
    functional: [
      "User management (register, login, profile)",
      "High-speed hotel search by location, dates, and filters",
      "Hotel detail view with room availability and pricing",
      "Reliable booking with no double‑booking",
      "Payment with exactly‑once charging",
      "Booking history, cancellation, and review system",
    ],
    nfr: [
      {
        k: "Scale",
        v: "1M bookings, 100M searches. Sharded ES, read replicas, connection pooling",
      },
      {
        k: "Search latency",
        v: "< 500 ms. Elasticsearch geo queries + Redis caching",
      },
      {
        k: "Booking consistency",
        v: "Strong (no double‑booking). Redis distributed lock + DB SELECT … FOR UPDATE",
      },
      {
        k: "Payment reliability",
        v: "Exactly‑once, no double charge. Idempotency key = booking_id, DB unique constraint",
      },
      {
        k: "Overall availability",
        v: "99.9 %. Multi‑region active‑passive, auto‑failover",
      },
    ],
    note: () => {
      return (
        <>
          <p>
            <strong>CAP trade‑off</strong>: Availability over consistency for
            search (AP). Strong consistency for booking and payment (CP) – the
            two users booking the same room for overlapping dates must never
            succeed simultaneously.
          </p>

          <h3 style={headingStyles}>Brief description of each service:</h3>

          <p>
            <strong>API Gateway</strong> – authentication (JWT), rate limiting,
            routing.
          </p>

          <p>
            <strong>User Service</strong> – registration, login, profile. Stores
            user data in PostgreSQL.
          </p>

          <p>
            <strong>Search Service</strong> – handles hotel search queries
            against Elasticsearch. Does not check date availability.
          </p>

          <p>
            <strong>Hotel / Room Service</strong> – manages hotel metadata, room
            definitions, price calendar, and room availability. Data stored in
            PostgreSQL; images on S3/CDN.
          </p>

          <p>
            <strong>Booking Service</strong> – the critical transaction
            boundary. Orchestrates availability checking, reservation creation,
            cancellation, and modification. Uses Redis locks + database
            transactions to enforce consistency.
          </p>

          <p>
            <strong>Payment Service</strong> – integrates with payment gateways
            (Stripe/Razorpay). Implements idempotency using booking_id. Handles
            webhooks and refunds.
          </p>

          <p>
            <strong>Kafka</strong> – asynchronous event bus for booking.created,
            booking.confirmed, payment.success, booking.cancelled, etc.
          </p>

          <p>
            <strong>Notification Service</strong> – consumes Kafka events and
            sends confirmation/reminder emails, SMS, push notifications.
          </p>

          <p>
            <strong>Review Service</strong> – stores and aggregates hotel
            reviews. Updates hotel rating asynchronously, synced to
            Elasticsearch via CDC.
          </p>

          <h3>Key Design Decisions & Rationale</h3>

          <h4 style={headingStyles}>
            Hotel Search – Elasticsearch, not for Availability
          </h4>
          <ul>
            <li>
              Elasticsearch is optimised for text + geo + static filters, not
              for rapidly changing inventory.
            </li>
            <li>
              Re-indexing every time a room is booked would be extremely costly
              and create inconsistency.
            </li>
            <li>
              <strong>Our approach:</strong> Search returns hotels matching
              location, price range, rating, amenities. A separate API (GET
              /v1/hotels/&123;id&125;/rooms?dates=...) queries PostgreSQL
              room_availability table to show real-time availability.
            </li>
            <p>
              <strong>Caching:</strong> Popular searches are cached in Redis
              (TTL 10 min), achieving a 60–70% hit rate and &lt; 500 ms latency.
            </p>
            <p>
              <strong>Why:</strong> Clean separation of concerns – search engine
              for discovery, transactional DB for inventory. Scalable and
              maintainable.
            </p>
          </ul>

          <h4 style={headingStyles}>
            Preventing Double Booking – Distributed Lock + Pessimistic DB Lock
          </h4>
          <ol>
            <p>The booking flow uses two layers of defence:</p>
            <li>
              <strong>Redis distributed lock (fast rejection)</strong>
            </li>
            <ul>
              <p>
                SETNX
                lock:hotel:&#123;id&#125;:room:&#123;id&#125;:&#123;checkIn&#125;:&#123;checkOut&#125;
                &#123;attemptId&#125; EX 30
              </p>
              <li>
                Key includes full date range → only one user can attempt to book
                that specific room and period.
              </li>
              <li>If lock already held, immediately return 409 Conflict.</li>
              <li>Lock auto-expires after 30 s, preventing deadlocks.</li>
            </ul>

            <li>
              <strong>Pessimistic database lock (ACID guarantee)</strong>
              <br />
              After acquiring the Redis lock, the service executes:
            </li>
            <pre
              style={{
                backgroundColor: "#1e1e1e",
                color: "#dcdcdc",
                padding: "20px",
                borderRadius: "8px",
                overflowX: "auto",
                fontFamily: "'Courier New', Courier, monospace",
                fontSize: "14px",
                lineHeight: 1.6,
              }}
            >
              <code>
                SELECT status FROM room_availability WHERE room_id = ? AND date
                BETWEEN checkIn AND checkOut FOR UPDATE;
              </code>
            </pre>
            <ul>
              <li>
                If any date is not Available, rollback, release Redis lock,
                return “not available”.
              </li>
              <li>If all available:</li>
              <br />
              <code>
                BEGIN; INSERT booking; UPDATE room_availability SET
                status='Booked' …; COMMIT;
              </code>
            </ul>
            <li>
              Finally, <strong>release Redis lock.</strong>
            </li>
            <br />
            <ul>
              <p>
                Why: Redis lock rejects concurrent attempts in ~2 ms. The
                database FOR UPDATE provides the ultimate guarantee within the
                transaction. The lock’s auto‑expiry protects against orphan
                locks if the service crashes.
              </p>
            </ul>
          </ol>
          <h3 style={headingStyles}>
            {" "}
            Payment Idempotency – Exactly‑Once Charging
          </h3>

          <ul>
            <li>
              <strong>Idempotency key</strong> = <code>booking_id</code> (unique
              per booking attempt).
            </li>
            <li>
              Payment Service calls the gateway (Stripe) with this key; the
              gateway ensures that duplicate requests within 24 h return the
              same payment intent, charging the card only once.
            </li>
            <li>
              <strong>Database constraint:</strong>{" "}
              <code>UNIQUE(booking_id)</code> on the <code>payments</code>{" "}
              table.
            </li>
            <li>
              Webhook handler: first checks if a payment record already exists (
              <code>SELECT … WHERE booking_id = ?</code>). If yes, acknowledge
              immediately. Otherwise, insert payment and update booking status
              in a transaction. The unique constraint prevents race conditions
              from concurrent webhook deliveries.
            </li>
          </ul>

          <blockquote>
            <strong>Why:</strong> Multi‑layer safety – gateway + DB constraint
            guarantees no double charge even if the user double‑clicks “Pay” or
            the webhook is retried.
          </blockquote>

          <h3 style={headingStyles}>Event‑Driven Notifications via Kafka</h3>

          <p>
            All side effects after a booking are <strong>asynchronous</strong>:
          </p>
          <ul>
            <li>
              Booking Service commits to DB → publishes{" "}
              <code>booking.created</code> event to Kafka.
            </li>
            <li>
              Payment Service processes webhook → publishes{" "}
              <code>payment.success</code> and <code>booking.confirmed</code>.
            </li>
            <li>
              Notification Service consumes these events and sends emails/SMS.
            </li>
          </ul>

          <blockquote>
            <strong>Why:</strong> Decouples core business logic from slow I/O
            (email, SMS). If the notification service is down, events are safely
            retained in Kafka. The booking itself is already durable.
          </blockquote>

          <h3 style={headingStyles}>Caching Strategy</h3>

          <ul>
            <li>
              <strong>Search results:</strong> Redis, key = hash(location +
              filters), TTL 10 min.
            </li>
            <li>
              <strong>Hotel details:</strong> Redis, TTL 30 min.
            </li>
            <li>
              <strong>User bookings:</strong> Redis, TTL 5 min, invalidated on
              new booking/cancellation.
            </li>
            <li>
              <strong>Images:</strong> S3 + CDN (CloudFront) → &lt; 50 ms
              globally, 95 % cache hit.
            </li>
          </ul>

          <blockquote>
            <strong>Why:</strong> Drastically reduces load on Elasticsearch and
            PostgreSQL, while keeping the system responsive.
          </blockquote>

          <h2 style={headingStyles}>Improvements to the Original Plan</h2>

          <p>While the design is solid, I’d propose a few refinements:</p>

          <ol>
            <li>
              <strong>
                Transactional Outbox for Reliable Event Publishing
              </strong>
              <br />
              The current design publishes Kafka events <strong>
                after
              </strong>{" "}
              the DB commit. If the process crashes between commit and publish,
              the event is lost.
              <br />
              <strong>Improvement:</strong> Write events into an{" "}
              <code>outbox</code> table within the same transaction. A separate
              relay process (e.g., Debezium or a simple poller) reads the outbox
              and pushes to Kafka. This guarantees at‑least‑once delivery
              without dual‑write problems.
            </li>
            <li>
              <strong>Booking Saga for Complex Workflows</strong>
              <br />
              Cancellation that involves a refund currently runs within a single
              Booking Service transaction + async refund call. For more complex
              compensation (e.g., partial refund, coupon re‑issue), a
              lightweight saga orchestrator (or durable workflow engine) would
              make the process more resilient and traceable.
            </li>
            <li>
              <strong>Payment Retry &amp; Rate‑Limiting</strong>
              <br />
              Add an explicit <strong>retry‑budget</strong> per booking to
              prevent infinite retry loops on payment failure, and rate‑limit
              payment initiation per user to protect the gateway.
            </li>
            <li>
              <strong>Distributed Lock Robustness</strong>
              <br />
              Redis <code>SETNX</code> with a single node is simple but not
              bullet‑proof in split‑brain scenarios. For a production system
              handling 1M bookings/day, consider using <strong>Redlock</strong>{" "}
              (multiple independent Redis instances) or a dedicated lock service
              like etcd. However, the 30‑s TTL and database{" "}
              <code>FOR UPDATE</code> already provide a strong safety net – so
              the current approach is acceptable for most cases.
            </li>
            <li>
              <strong>Availability Queries with Inventory Caching</strong>
              <br />
              For high‑demand hotels, the <code>room_availability</code> table
              could become a bottleneck. We could pre‑compute and cache{" "}
              <strong>room‑type level inventory</strong> (e.g., “5 Deluxe rooms
              left”) with a short TTL (1 min) to serve quick availability
              checks, falling back to precise DB checks during booking.
            </li>
          </ol>
        </>
      );
    },
  },
  "cloud-storage": {
    overview:
      "A multi-region, scalable file storage and sync platform handling billions of files, with resumable uploads, version history, sharing, and cross-device sync.",
    functional: [
      "Upload/download files (large files supported) and create folders",
      "Resumable uploads (resume after disconnect)",
      "Share files/folders with permissions",
      "Version history (restore older versions)",
      "Cross-device sync (push/pull updates)",
    ],
    nfr: [
      {
        k: "Scale",
        v: "Billions of files; large total storage; multi-region",
      },
      {
        k: "Durability",
        v: "No data loss for stored blobs (multi-AZ/replication)",
      },
      {
        k: "Consistency",
        v: "Eventual consistency is acceptable for cross-device synchronization",
      },
    ],
    note: () => {
      return (
        <>
          <h2 style={headingStyles}>Core Principles & Why</h2>
          <ul>
            <li>
              <strong>Simplicity over distributed consensus:</strong> We use a
              single strongly-consistent metadata store per region and
              asynchronous events for sync. This avoids complex quorum writes on
              every file operation while still giving users the immediate
              consistency they expect for folder/file listings.
            </li>
            <li>
              <strong>Chunk-level deduplication by content hash:</strong> Files
              are split into fixed-size chunks (e.g., 4 MB). Each chunk is named
              by its SHA-256 hash in the blob store. Identical chunks are stored
              only once, saving massive space and reducing upload time when
              similar files or new versions are uploaded.
            </li>
            <li>
              <strong>Event-driven sync with eventual consistency:</strong>{" "}
              Cross-device sync is fundamentally eventual. We push change events
              (file created, edited, deleted) to interested devices via a
              pub/sub system, keeping the user experience near-real-time without
              blocking the primary metadata path.
            </li>
          </ul>
          <h5 style={headingStyles}>Key components:</h5>
          <ul>
            <li>
              <strong>Metadata Service:</strong> Handles folder/file CRUD,
              permission checks, versioning, and upload init/commit. It owns all
              metadata and enforces quotas/permissions.
            </li>
            <li>
              <strong>Metadata DB:</strong> A horizontally scalable relational
              database (e.g., CockroachDB or Spanner) for strong consistency on
              metadata. Each region has its own write master, with cross-region
              replication for disaster recovery.
            </li>
            <li>
              <strong>Blob Store:</strong> An object store (AWS S3, GCS, etc.).
              We store deduplicated chunks and link them to file versions via
              the metadata DB. The blob store is not authoritative; metadata DB
              holds the truth.
            </li>
            <li>
              <strong>Upload Service (built into API):</strong> Generates
              pre-signed URLs for direct chunk uploads. Tracks upload sessions
              (resumable) in a fast KV store (Redis) to handle reconnect without
              polluting the main DB.
            </li>
            <li>
              <strong>Event Bus &amp; Sync Fanout:</strong> After a commit, we
              publish a lightweight event. A sync service fans out to active
              devices via WebSockets/push notifications; offline devices poll a
              changelog on reconnect.
            </li>
          </ul>
          <p>
            Why not a distributed file system? We don’t need POSIX semantics; a
            metadata layer over an object store gives us cost-effective scale,
            multi-region durability, and fine-grained versioning/dedup without
            the operational complexity of something like HDFS or Ceph.
          </p>
          <h2 style={headingStyles}>Simplified Data Model</h2>
          <p>
            The entities you listed map to three main DB tables plus a chunk
            index.
          </p>
          <ul>
            <li>
              <strong>folder</strong> (folder_id, parent_folder_id &rarr;
              folder.folder_id, owner_id, name, …)
            </li>
            <li>
              <strong>file</strong> (file_id, parent_folder_id &rarr;
              folder.folder_id, owner_id, name, size_bytes, current_version_id
              &rarr; file_version.version_id, …)
            </li>
            <li>
              <strong>file_version</strong> (version_id, file_id &rarr;
              file.file_id, created_at, created_by, size_bytes, …)
            </li>
            <li>
              <strong>file_version_chunk</strong> (version_id &rarr;
              file_version.version_id, chunk_index, chunk_hash &rarr;
              chunk.chunk_hash)
            </li>
            <li>
              <strong>chunk</strong> (chunk_hash, object_key, size_bytes,
              checksum) — dedup table.
            </li>
          </ul>
          <p>
            All write/read paths go through the Metadata Service so permissions
            and quotas are always enforced.
          </p>

          <p>
            <strong>Improvement:</strong> Instead of separate Chunk and
            FileVersionChunk tables we use a combined approach where
            file_version_chunk simply references chunk_hash, and chunk is
            maintained lazily. This avoids double joins and lets us check
            existence of a chunk hash in the blob store with a single head
            request.
          </p>
          <h2 style={headingStyles}>Upload Flow (Resumable & Deduplicated)</h2>
          <ol>
            <li>
              <strong>Init:</strong> Client sends fileName, fileSize,
              parentFolderId. Server creates an upload session in Redis
              (upload_session_id) and returns chunk size (4 MB) and session
              details.
            </li>
            <li>
              <strong>Chunking:</strong> Client splits the file, computes
              SHA-256 per chunk.
            </li>
            <li>
              <strong>Request signed URL for chunk N:</strong> Client calls
              /upload/session/&#123;id&#125;/chunk/&#123;N&#125; with the chunk
              hash.
              <ul>
                <li>
                  <strong>Server checks Redis:</strong> if chunk N already
                  uploaded &rarr; skip URL, mark complete.
                </li>
                <li>
                  <strong>Otherwise, check chunk table (content dedup):</strong>{" "}
                  if hash exists, we can link it directly without re-upload;
                  return “already exists”.
                </li>
                <li>
                  <strong>If neither:</strong> generate a pre-signed URL
                  (expiring, for direct upload to blob store) and note in Redis
                  that chunk N is pending.
                </li>
              </ul>
            </li>
            <li>
              <strong>Client uploads:</strong> directly to the blob store
              (parallel).
            </li>
            <li>
              <strong>Resume:</strong> On reconnect, client asks
              /upload/session/&#123;id&#125;/status &rarr; server returns list
              of completed chunks from Redis. Client only retries missing
              chunks.
            </li>
            <li>
              <strong>Commit:</strong> Client calls
              /upload/session/&#123;id&#125;/commit with final chunk list and
              hashes.
            </li>
            <li>
              <strong>Server atomically:</strong>
              <ul>
                <li>
                  Creates a new file_version, links chunks, updates
                  file.current_version_id, deducts quota, and publishes a Kafka
                  event.
                </li>
                <li>Redis session is cleaned up.</li>
              </ul>
            </li>
          </ol>
          <p>
            Why this is robust: Session state in Redis is ephemeral; the source
            of truth emerges only at commit. Even if Redis is lost, the client
            can re-init and re-upload (though resumability may break for
            in-flight sessions, which is an acceptable trade-off for operational
            simplicity). Dedup at chunk level saves upload bandwidth and
            storage.
          </p>
          <p>
            <strong>Improvement:</strong> Add an async malware scan service that
            reads newly committed chunks from Kafka. If malicious content is
            found, we can mark the version as blocked/delete it without holding
            up the commit. This keeps uploads fast.
          </p>
          <h2 style={headingStyles}>Sync Engine – How It Works</h2>
          <ul>
            <li>
              <strong>Local Agent:</strong> Watches a synced folder. Changes are
              hashed and compared with remote state. Deltas are uploaded via the
              same upload API.
            </li>
            <li>
              <strong>Server side:</strong> After a commit (create/edit/delete)
              a compact event is emitted:{" "}
              <code>
                &#123;event_type, file_id, version_id, parent_folder, user_id,
                device_id&#125;
              </code>
              .
            </li>
            <li>
              <strong>Fanout:</strong> A sync service maintains WebSocket
              connections to online devices. It filters events by user and
              folder permissions, and pushes minimal “invalidation” notices.
            </li>
            <li>
              <strong>Pull on reconnect:</strong> A device polling since a known
              cursor retrieves all events it missed, then reconciles locally.
            </li>
          </ul>
          <p>
            <strong>Conflict handling</strong>: For binary files, we default to
            last-writer-wins (based on server timestamp). For structured formats
            we can later add merge handlers. Version history means no data is
            ever lost, even if a conflict is resolved by overwrite.
          </p>
          <p>
            <strong>Why eventual consistency is acceptable here</strong>: The
            sync target is personal/shared folders, not collaborative real-time
            editing. Users expect a short delay and occasional conflicts, as
            with Dropbox/OneDrive. Strong consistency across devices would add
            huge latency and kill the user experience.
          </p>
          <h2 style={headingStyles}>Scaling & Durability</h2>
          <ul>
            <li>
              <strong>Metadata scaling:</strong> Shard by folder_id prefix or
              user namespace. Queries within a folder hierarchy are local to a
              shard. Cross-shard operations (sharing, moving) are infrequent and
              manageable via 2PC or saga patterns.
            </li>
            <li>
              <strong>Blob scale:</strong> Object stores are effectively
              infinite. We set lifecycle policies to transition old versions to
              cold storage but never delete them (until explicit user action).
            </li>
            <li>
              <strong>Multi-region durability:</strong> The blob store is set to
              multi-AZ redundancy; for cross-region disaster recovery we
              replicate the metadata DB asynchronously and copy the blob data
              via bucket cross-region replication. In a disaster, we fail over
              the API endpoint and metadata writer.
            </li>
          </ul>
          <p>
            <strong>Why not multi-master writes everywhere?</strong> Complexity,
            cost, and latency. We use a primary region for each user/shard, and
            read replicas elsewhere. The sync system already handles the fact
            that a device in a different region might see a tiny delay.
          </p>
          <h2 style={headingStyles}>Extra Improvements for Robustness</h2>
          <ul>
            <li>
              <strong>Quota &amp; validations:</strong> Checksum verification
              before commit; server-side size validation; quota enforced in
              Metadata Service on new version creation, with a soft/hard limit
              approach.
            </li>
            <li>
              <strong>Version pruning:</strong> Allow users to set version
              retention policies (e.g., keep last 30 days, or last N versions)
              to control storage cost.
            </li>
            <li>
              <strong>Sharing &amp; permissions:</strong> Implemented as an
              access control list (ACL) on folders/files, stored in the metadata
              DB. Share links generate short-lived signed URLs that bypass the
              ACL for view-only access, offloading auth to the URL validity.
            </li>
          </ul>
          <h2 style={headingStyles}>Summary</h2>
          <ul>
            <li>
              <strong>Simple to operate:</strong> stateless API servers, a
              single strongly-consistent metadata database, and an object store.
            </li>
            <li>
              <strong>Cost-efficient:</strong> chunk dedup and direct-to-blob
              upload keep bandwidth and storage low.
            </li>
            <li>
              <strong>Scalable:</strong> metadata sharding + blob store scales
              horizontally; the event bus decouples sync from core operations.
            </li>
            <li>
              <strong>Resilient:</strong> upload sessions are ephemeral;
              metadata commit is atomic; all data is versioned.
            </li>
          </ul>
        </>
      );
    },
  },
};

export default function Docs() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [active, setActive] = useState(id || "url-shortener");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const el = buttonRefs.current[active];
    if (el && containerRef.current) {
      // Ensure the active button is visible in the horizontal scroller
      el.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [active]);

  const design = designs.find((d) => d.id === active) || designs[0];
  const content = fullContent[active] || fullContent["url-shortener"];

  const handleTab = (tabId: string) => {
    setActive(tabId);
    navigate(`/docs/${tabId}`, { replace: true });
  };

  return (
    <div
      style={{
        background: "#fff",
        color: "#1a1a1a",
        minHeight: "100vh",
        fontFamily:
          'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <header
        style={{
          borderBottom: "1px solid #e5e7eb",
          position: "sticky",
          top: 0,
          background: "#fff",
          zIndex: 10,
        }}
      >
        <div style={{ maxWidth: 800, margin: "0 auto", padding: "14px 20px" }}>
          <Link
            to="/"
            style={{
              textDecoration: "none",
              color: "#4b5563",
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            ← Back to Portfolio
          </Link>
        </div>
      </header>

      <div
        style={{ maxWidth: 800, margin: "0 auto", padding: "32px 20px 80px" }}
      >
        <div
          style={{
            display: "flex",
            gap: 4,
            position: "sticky",
            top: 50,
            background: "#fff",
            zIndex: 20,
            flexWrap: "nowrap",
            alignItems: "center",
            borderBottom: "1px solid #e5e7eb",
            marginBottom: 32,
            overflowX: "auto",
            WebkitOverflowScrolling: "touch",
            paddingBottom: 4,
          }}
          ref={containerRef}
        >
          {designs.map((d) => (
            <button
              key={d.id}
              onClick={() => handleTab(d.id)}
              ref={(el) => {
                buttonRefs.current[d.id] = el;
              }}
              style={{
                padding: "12px 14px",
                border: "none",
                background: "none",
                cursor: "pointer",
                fontSize: 14,
                color: active === d.id ? "#111827" : "#6b7280",
                borderBottom: `2px solid ${active === d.id ? "#111827" : "transparent"}`,
                marginBottom: -1,
                whiteSpace: "nowrap",
                fontWeight: active === d.id ? 600 : 400,
                fontFamily: "inherit",
              }}
            >
              {d.title}
            </button>
          ))}
        </div>

        <h1
          style={{
            fontSize: 28,
            fontWeight: 700,
            margin: "0 0 8px",
            letterSpacing: "-0.02em",
            color: "#111827",
            background: "none",
            WebkitBackgroundClip: "unset",
            WebkitTextFillColor: "unset",
          }}
        >
          {design.title} — Production Design
        </h1>
        <div style={{ color: "#6b7280", fontSize: 13, marginBottom: 28 }}>
          System Design • Last updated 2026
        </div>
        <div>
          <img
            style={{
              width: "100%",
              borderRadius: 8,
              border: "1px solid #e5e7eb",
            }}
            src={design.diagram}
            alt={design.title}
          />
        </div>
        <h2 style={headingStyles}>Overview</h2>
        <p style={{ lineHeight: 1.7, marginBottom: 16 }}>{content.overview}</p>

        <h2 style={headingStyles}>Functional Summary</h2>
        <ul style={{ paddingLeft: 20, lineHeight: 1.7 }}>
          {content.functional.map((f, i) => (
            <li key={i} style={{ marginBottom: 6 }}>
              {f}
            </li>
          ))}
        </ul>

        <h2 style={headingStyles}>Non-Functional Requirements</h2>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: 14,
            margin: "16px 0",
          }}
        >
          <tbody>
            {content.nfr.map((row, i) => (
              <tr key={i}>
                <td
                  style={{
                    ...tableCellStyles,
                    fontWeight: 600,
                    width: 180,
                    background: "#f9fafb",
                  }}
                >
                  {row.k}
                </td>
                <td style={tableCellStyles}>{row.v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {content.note()}
      </div>
    </div>
  );
}
