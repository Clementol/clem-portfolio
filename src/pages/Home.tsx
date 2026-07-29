import { useState } from "react";
import { Link } from "react-router-dom";
import { designs, type Design } from "../data/designs";
import DesignModal from "../components/DesignModal";


function Thumb({ id }: { id: string }) {
  const design = designs.find((d) => d.id === id);
  if (!design || !design.diagram) {
    return <svg viewBox="0 0 660 160" fill="none"> 
     <rect width="660" height="160" fill="#0d0d14" />       
      <g stroke="url(#g)" strokeWidth="1.4">         
        <defs>            <linearGradient id="g">              <stop stopColor="#3b82f6" />              <stop offset="1" stopColor="#06b6d4" />            </linearGradient>          </defs>         
         <rect            x="40"            y="65"            width="70"            height="32"            rx="8"            fill="#101726"            stroke="#253048"          />          
         <rect            x="150"            y="52"            width="90"            height="52"            rx="10"            fill="#0b1324"            stroke="url(#g)"          />         
          <rect            x="280"            y="65"            width="80"            height="32"            rx="8"            fill="#101726"            stroke="#253048"          />         
           <rect            x="400"            y="42"            width="80"            height="32"            rx="8"            fill="#101726"            stroke="#253048"          />        
             <rect            x="400"            y="88"            width="80"            height="32"            rx="8"            fill="#101726"            stroke="#253048"          />          <rect            x="520"            y="65"            width="80"            height="32"            rx="8"            fill="#101726"            stroke="#253048"          />       
      </g>      
      </svg>
  }

  return <img src={design.diagram} alt={design.title ?? id} />;
}

export default function Home() {
  const [filter, setFilter] = useState("all");
  const [active, setActive] = useState(null as unknown as (null | Design));
  const [mobileOpen, setMobileOpen] = useState(false);

  const filtered = designs.filter(
    (d) => filter === "all" || d.category.includes(filter),
  );

  return (
    <>
      <header>
        <div className="container nav-wrap">
          <a href="#" className="logo">
            <div className="logo-mark">OC</div>
            <span className="logo-text">clem.engineer</span>
          </a>
          <nav>
            <ul>
              <li>
                <a href="#about">About</a>
              </li>
              <li>
                <a href="#skills">Skills</a>
              </li>
              <li>
                <a href="#designs">System Designs</a>
              </li>
              <li>
                <a href="#contact">Contact</a>
              </li>
            </ul>
          </nav>
          <div className="nav-cta">
            <a href="https://drive.google.com/file/d/1wbATcX1RvoSW-EGQn3wkYg0qUGxf5DhX/view?usp=drive_link" className="btn-resume" target="_blank" rel="noopener noreferrer">
              Resume
            </a>
            <button
              className="mobile-btn"
              aria-label="Menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(v => !v)}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
        <div className={`mobile-nav ${mobileOpen ? 'open' : ''}`}>
          <a href="#about" onClick={() => setMobileOpen(false)}>About</a>
          <a href="#skills" onClick={() => setMobileOpen(false)}>Skills</a>
          <a href="#designs" onClick={() => setMobileOpen(false)}>System Designs</a>
          <a href="#contact" onClick={() => setMobileOpen(false)}>Contact</a>
        </div>
      </header>

      <section className="hero" id="about">
        <div className="container">
          <div className="hero-eyebrow">
            <span className="dot"></span>Available for backend roles
          </div>
          <h1>Building Systems That Scale</h1>
          <p className="hero-sub">
            Software Engineer focused on distributed systems, backend
            architecture, and performance.
          </p>
          <div className="hero-ctas">
            <a href="#designs" className="btn-primary">
              View System Designs
            </a>
            <Link to="/docs" className="btn-secondary">
              Full Documentation
            </Link>
          </div>
        </div>
      </section>

      <section id="skills" className="skills">
        <div className="container">
          <div className="section-header" style={{ marginBottom: "30px" }}>
            <h2 className="section-title">Skills & Tools</h2>
          </div>
          <div className="skills-pills">
            <span className="pill">Go</span>
            <span className="pill">Python</span>
            <span className="pill">TypeScript</span>
            <span className="pill">Redis</span>
            <span className="pill">PostgreSQL</span>
            <span className="pill">Kafka</span>
            <span className="pill">Kubernetes</span>
            <span className="pill">AWS</span>
            <span className="pill">System Design</span>
            <span className="pill">Distributed Systems</span>
          </div>
        </div>
      </section>

      <section id="designs">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">System Designs</h2>
            <p className="section-sub">
              Deep dives into production-ready architectures
            </p>
            <div className="filter-tabs">
              {["all" ,'backend','fintech'].map((f) => (
                <button
                  key={f}
                  className={`filter-btn ${filter === f ? "active" : ""}`}
                  onClick={() => setFilter(f)}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="design-grid">
            {filtered.map((d) => (
              <article
                key={d.id}
                className="design-card"
                onClick={() => setActive(d)}
              >
                <div className="design-thumb">
                  <div className="design-thumb-inner">
                    <Thumb id={d.id} />
                  </div>
                </div>
                <div className="card-content">
                  <h3 className="card-title">{d.title}</h3>
                  <p className="card-desc">{d.overview}</p>
                  <div className="card-tags">
                    {d.tags.map((t) => (
                      <span key={t} className="tag">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

          <section id="contact" className="contact">
      <div className="container">
        <div className="contact-card">
          <h2 className="contact-title">Let's build something reliable</h2>
          <p className="contact-desc">Open to staff/principal backend roles and system design consulting.</p>
          <a href="mailto:clementolaniyan95@gmail.com" className="btn-primary" style={{ justifyContent: 'center' }} >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><path d="M22 6l-10 7L2 6"/></svg>
            clementolaniyan95@gmail.com
          </a>
          <div className="socials">
            <a href="#" className="social-btn" aria-label="LinkedIn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 0H5C2.239 0 0 2.239 0 5v14c0 2.761 2.239 5 5 5h14c2.761 0 5-2.239 5-5V5c0-2.761-2.239-5-5-5zM7 19H4V8h3v11zM5.5 6.732c-.966 0-1.75-.79-1.75-1.764S4.534 3.204 5.5 3.204s1.75.79 1.75 1.764-.784 1.764-1.75 1.764zM20 19h-3v-5.604c0-3.368-4-3.113-4 0V19h-3V8h3v1.765c1.397-2.586 7-2.777 7 2.476V19z" />
              </svg>
            </a>
            <a href="#" className="social-btn" aria-label="GitHub">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-1.9c-3.2.69-3.87-1.54-3.87-1.54-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.74 2.68 1.24 3.33.95.1-.74.4-1.24.72-1.52-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.47.11-3.06 0 0 .96-.31 3.15 1.18a10.97 10.97 0 015.73 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.77.11 3.06.73.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.4-5.25 5.69.41.36.78 1.08.78 2.18v3.23c0 .3.21.66.79.55C20.71 21.4 24 17.08 24 12c0-6.27-5.23-11.5-11.999-11.5z" />
              </svg>
            </a>
            {/* <a href="#" className="social-btn" aria-label="X">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            </a> */}
          </div>
        </div>
      </div>
    </section>

      <footer>
        <div className="container">© {new Date().getFullYear()}</div>
      </footer>

      {active && (
        <DesignModal design={active} onClose={() => setActive(null)} />
      )}
    </>
  );
}
