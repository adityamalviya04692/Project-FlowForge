import Signals from './Signals';
import { useEffect, useRef, useState } from 'react';
import './landing.css';
const GITHUB = 'https://github.com/adityamalviya04692/Project-FlowForge';
const APP = '#/app';
const CODE: Record<string, string> = {
  'DuckDB SQL': `WITH latest AS (
  SELECT * EXCLUDE (rn) FROM (
    SELECT *, row_number() OVER (PARTITION BY order_id ORDER BY updated_at DESC) AS rn
    FROM raw.orders) WHERE rn = 1
), valid AS (
  SELECT * FROM latest WHERE status <> 'cancelled' AND quantity > 0
)
SELECT order_date, sum(quantity * unit_price) AS revenue, count(*) AS orders
FROM valid LEFT JOIN raw.customers USING (customer_id)
GROUP BY order_date;`,
  PySpark: `w = Window.partitionBy("order_id").orderBy(F.col("updated_at").desc())
latest = orders.withColumn("rn", F.row_number().over(w)).filter("rn = 1").drop("rn")
valid = latest.filter((F.col("status") != "cancelled") & (F.col("quantity") > 0))
daily = (valid.join(customers, "customer_id", "left")
    .groupBy("order_date")
    .agg(F.sum(F.col("quantity") * F.col("unit_price")).alias("revenue"),
         F.count("*").alias("orders")))
daily.write.format("delta").mode("overwrite").saveAsTable("gold.daily_revenue")`,
  dbt: `-- models/gold/daily_revenue.sql
{{ config(materialized='table') }}
select order_date,
       sum(quantity * unit_price) as revenue,
       count(*) as orders
from {{ ref('valid_orders') }}
left join {{ ref('customers') }} using (customer_id)
group by order_date

-- models/gold/schema.yml: not_null and unique tests on order_date`,
};

const SPECS: [string, string][] = [
  ['Engine', 'DuckDB-WASM, running in your browser tab'],
  ['Transforms', 'Filter, select, derive, dedupe, join, union, aggregate, window, sort, pivot'],
  ['Quality gates', 'Not-null, unique, accepted range and row-count checks that stop a run'],
  ['Exports', 'DuckDB SQL, Spark SQL, PySpark and a dbt project as a zip'],
  ['Inputs', 'CSV, Parquet and JSON files, or the bundled sample warehouse'],
  ['Storage', 'Your browser. Nothing is uploaded'],
  ['Display', 'P1 green, P3 amber or P4 white phosphor, scanlines optional'],
  ['Price', 'Free and open source (MIT)'],
];

function CodeTabs() {
  const names = Object.keys(CODE);
  const [tab, setTab] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState({ x: 0, w: 0 });
  useEffect(() => {
    const el = tabs.current?.children[tab] as HTMLElement | undefined;
    if (el) setBar({ x: el.offsetLeft, w: el.offsetWidth });
  }, [tab]);
  return (
    <div className="ff-code">
      <div className="ff-tabs" role="tablist" ref={tabs}>
        {names.map((n, i) => (
          <button key={n} role="tab" aria-selected={tab === i} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>
            {n}
          </button>
        ))}
        <i className="ff-tab-bar" style={{ transform: `translateX(${bar.x}px)`, width: bar.w }} aria-hidden="true" />
      </div>
      <pre key={tab} className="ff-code-body" role="tabpanel">
        <code>{CODE[names[tab]]}</code>
      </pre>
    </div>
  );
}

const chapters = ['Workstation', 'Workflow', 'Code', 'Features', 'Engine', 'FAQ'];
const steps = [
  [
    'Load',
    'Start with a file.',
    'Drop a CSV, JSON or Parquet file onto the canvas. Or start with the sample orders, products and customers.',
  ],
  [
    'Transform',
    'Keep the latest order.',
    'Sort updates by timestamp and keep one row per order. Remove cancelled orders before computing revenue.',
  ],
  ['Join', 'Connect the tables.', 'Join orders to customers and products. Check the schema and preview rows at each step.'],
  [
    'Export',
    'Ship the result.',
    'Group revenue by day. Download generated SQL, PySpark or a dbt project for the pipeline you just built.',
  ],
];
const faq = [
  ['Do I need to install DuckDB?', 'No. FlowForge loads DuckDB-WASM in the browser when you open the workstation.'],
  [
    'Can I use my own data?',
    'Yes. Add CSV, JSON or Parquet files in the workstation. Start with a small file if your device has limited memory.',
  ],
  [
    'Where does my data go?',
    'Your files are processed in this browser. Save the pipeline definition and keep your source files so you can reopen it later.',
  ],
  [
    'Does FlowForge run Spark?',
    'Local execution uses DuckDB. FlowForge generates Spark SQL and PySpark for you to review and run in your Spark environment.',
  ],
  ['Is it free?', 'Yes. The project is open source under the MIT license.'],
];
function Label({ n }: { n: number }) {
  return (
    <div className="ff-label">
      0{n}　{chapters[n - 1]}
    </div>
  );
}
function Brand() {
  return (
    <a className="ff-logo" href="#top">
      <svg viewBox="2 6 29 20" width="36" height="25" aria-hidden="true">
        <use href="./flowforge.svg#mark" />
      </svg>
      FlowForge
    </a>
  );
}
function Metrics() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    let id = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      function draw(now: number) {
        const t = Math.min(1, (now - start) / 1250);
        el.querySelectorAll('b').forEach(
          (x) => (x.textContent = Math.round(Number(x.dataset.value) * (1 - (1 - t) ** 3)).toLocaleString('en-US')),
        );
        if (t < 1) id = requestAnimationFrame(draw);
      }
      id = requestAnimationFrame(draw);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(id);
    };
  }, []);
  return (
    <div className="ff-metrics" ref={ref}>
      {[
        [3200, 'Order rows'],
        [600, 'Customers'],
        [72, 'Products'],
        [16, 'Pipeline steps'],
        [2, 'Outputs'],
      ].map(([v, l]) => (
        <div key={l}>
          <b data-value={v}>{v}</b>
          {l}
        </div>
      ))}
    </div>
  );
}
export default function Landing() {
  const [running, setRunning] = useState(true);
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState('');
  const [step, setStep] = useState(0);
  const [opened, setOpened] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!,
      workflow = el.querySelector<HTMLElement>('#Workflow')!,
      deck = el.querySelector<HTMLElement>('.ff-deck')!;
    const sections = Array.from(el.querySelectorAll('section[id]'));
    const watcher = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle('shown', e.isIntersecting)),
      { rootMargin: '0px 0px -4% 0px' },
    );
    el.querySelectorAll('h2,.ff-feature,.ff-intro p,.ff-code,.ff-faq,.ff-metrics,.ff-word').forEach((x) => {
      x.classList.add('enter');
      watcher.observe(x);
    });
    let raf = 0;
    function update() {
      raf = 0;
      const vh = innerHeight,
        rect = workflow.getBoundingClientRect(),
        r = deck.getBoundingClientRect();
      const current = sections.filter((s) => s.getBoundingClientRect().top <= vh * 0.38).pop();
      setActive(current?.id ?? '');
      setStep(Math.max(0, Math.min(3, Math.round((-rect.top / (rect.height - vh)) * 3))));
      if (r.top < vh && r.bottom > 0)
        deck.style.setProperty('--tilt', Math.max(-8, Math.min(26, (r.top / vh - 0.12) * 36)) + 'deg');
    }
    const scroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', scroll);
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', scroll);
    };
  }, []);
  const go = (i: number) => {
    const node = document.getElementById('Workflow')!;
    window.scrollTo({
      top: node.getBoundingClientRect().top + scrollY + (i * (node.offsetHeight - innerHeight)) / 3,
      behavior: 'smooth',
    });
  };
  return (
    <div
      className="ff-landing"
      ref={root}
      id="top"
      data-running={running}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setMenu(false);
      }}
    >
      <header className="ff-nav">
        <Brand />
        <nav className={menu ? 'open' : ''}>
          {chapters.map((x) => (
            <a key={x} href={'#' + x} aria-current={active === x ? 'location' : undefined} onClick={() => setMenu(false)}>
              {x}
            </a>
          ))}
        </nav>
        <button
          className="ff-play"
          aria-label={running ? 'Pause animation' : 'Play animation'}
          onClick={() => setRunning(!running)}
        >
          {running ? 'Ⅱ' : '▶'}
        </button>
        <a className="ff-action compact" href={APP}>
          ↗　Open app
        </a>
        <button className="ff-menu" aria-expanded={menu} onClick={() => setMenu(!menu)} aria-label="Menu">
          {menu ? '×' : '☰'}
        </button>
      </header>
      <div className="ff-hero">
        <div className="ff-label">Visual ETL workstation</div>
        <h1>
          <span>Draw the pipeline.</span>
          <span>Ship the code.</span>
        </h1>
        <div className="ff-wave">
          <Signals running={running} />
          <div className="ff-read">
            <span>
              Orders<b>3,200</b>
            </span>
            <span>
              Steps<b>16</b>
            </span>
            <span>
              Outputs<b>02</b>
            </span>
          </div>
        </div>
        <div className="ff-bottom">
          <p>
            Build a data pipeline on a canvas. Run it in your browser with DuckDB, inspect the rows at every step, then
            export SQL, PySpark or dbt.
          </p>
          <div>
            <div className="ff-actions">
              <a href={APP} className="ff-action">
                ↗　Open workstation
              </a>
              <a className="ff-action outline" href="#Workstation">
                ▷　See it run
              </a>
            </div>
            <small>Free and open source · No installation</small>
          </div>
        </div>
      </div>
      <div className="ff-ticker">
        <div>
          {Array.from({ length: 4 }, (_, i) => (
            <span key={i} aria-hidden={i > 0}>
              CSV · Parquet · JSON　　 ✳　　 Local DuckDB execution　　 ✳　　 Column previews　　 ✳　　 Quality checks　　
              ✳　　 SQL · PySpark · dbt　　 ✳　　{' '}
            </span>
          ))}
        </div>
      </div>
      <div className="ff-intro">
        <div className="ff-label">Why FlowForge</div>
        <p>
          Follow one order from source to sale. <em>See where a row disappears</em>, which join changed the count and how the
          final number was calculated.
        </p>
      </div>
      <section id="Workstation">
        <Label n={1} />
        <div className="ff-head">
          <h2>
            One canvas.
            <br />
            Every step.
          </h2>
          <p>
            Open a working 16-step pipeline. Select a node to see the records behind it, then change a rule and run it again.
          </p>
        </div>
        <div className="ff-deck">
          <a href={APP} aria-label="Open the sample workstation">
            <img
              src="./workstation.webp"
              width="1500"
              height="920"
              alt="FlowForge visual pipeline editor with orders and customers"
            />
            <span>Launch workstation ↗</span>
          </a>
        </div>
      </section>
      <section id="Workflow">
        <div className="ff-stick">
          <Label n={2} />
          <h2>From orders to revenue.</h2>
          <div className="ff-stage">
            <div key={step} className="ff-step">
              <small>0{step + 1} / 04</small>
              <h3>{steps[step][1]}</h3>
              <p>{steps[step][2]}</p>
            </div>
            <div className="ff-points">
              <Signals cloud running={running} />
            </div>
          </div>
          <div className="ff-dots">
            {steps.map(([x], i) => (
              <button key={x} aria-pressed={step === i} onClick={() => go(i)}>
                {x}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section id="Code">
        <Label n={3} />
        <div className="ff-head">
          <h2>
            One pipeline.
            <br />
            Three languages.
          </h2>
          <p>
            Switch between excerpts of the daily revenue query. Open the workstation to generate code for your own graph.
          </p>
        </div>
        <CodeTabs />
      </section>
      <section id="Features">
        <Label n={4} />
        <h2>Inside the workstation.</h2>
        <div className="ff-features">
          {[
            ['Transform', 'Filter records, derive columns and run window functions.', '3200 → 3000 → 2751'],
            ['Validate', 'Stop a run when a key is missing or a value falls outside its range.', '✓　NOT NULL'],
            ['Inspect', 'Preview rows, types and generated SQL for any node.', 'order_id　VARCHAR'],
            ['Export', 'Download a dbt project or take the SQL and PySpark code.', 'daily_revenue.sql'],
          ].map(([name, text, example], i) => (
            <a className="ff-feature" key={name} href={APP}>
              <small>0{i + 1}　↗</small>
              <h3>{name}</h3>
              <p>{text}</p>
              <code>{example}</code>
            </a>
          ))}
        </div>
      </section>
      <section id="Engine">
        <Label n={5} />
        <h2>The sample warehouse.</h2>
        <Metrics />
        <dl>
          {SPECS.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section id="FAQ">
        <div>
          <Label n={6} />
          <h2>
            Questions
            <br />& answers.
          </h2>
        </div>
        <div>
          {faq.map(([q, a], i) => (
            <div key={q} className="ff-faq">
              <button aria-expanded={opened === i} onClick={() => setOpened(opened === i ? -1 : i)}>
                {q}
                <span>+</span>
              </button>
              <div>
                <p>{a}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <footer>
        <div>
          <Brand />
          <a href={GITHUB} target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
          <a href="https://adityamalviya04692.github.io/Portfolio/">Aditya Malviya ↗</a>
          <a href={APP}>Open workstation ↗</a>
        </div>
        <a className="ff-word" href="#top">
          FlowForge
        </a>
        <div>
          <small>FF–8086 · Browser workstation</small>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </div>
  );
}
