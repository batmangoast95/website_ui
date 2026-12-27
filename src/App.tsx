import { useState } from "react";
import { Link, Route, Routes } from "react-router-dom";
import {
  ArrowDownRight, ArrowRight, Bookmark, Check, ChevronDown, Compass,
  ExternalLink, Flame, Menu, Search, ShieldCheck, Sparkles, Users, X
} from "lucide-react";

type Listing = {
  title: string;
  category: string;
  description: string;
  tag: string;
  tone: string;
};

const featured: Listing[] = [
  { title: "The After Hours Edit", category: "Curated collection", description: "A considered guide to independent spaces and late-night culture.", tag: "EDITOR'S PICK", tone: "plum" },
  { title: "Creator Conversations", category: "Community", description: "Thoughtful discussions with people shaping digital culture.", tag: "COMMUNITY", tone: "copper" },
  { title: "Independent Discoveries", category: "Directory", description: "Explore verified destinations beyond the usual algorithm.", tag: "NEW & NOTED", tone: "blue" }
];

const trending: Listing[] = [
  { title: "The Velvet Room", category: "Community", description: "A private members' space for culture, recommendations and conversation.", tag: "TRENDING", tone: "wine" },
  { title: "Studio Afterdark", category: "Creator", description: "An independent creator profile with official destination links.", tag: "CREATOR SPOTLIGHT", tone: "amber" },
  { title: "The Discovery Index", category: "Directory", description: "A hand-picked index of independent platforms and experiences.", tag: "VERIFIED LINK", tone: "forest" }
];

function Header() {
  const [open, setOpen] = useState(false);
  return <header className="site-header">
    <div className="header-inner">
      <Link to="/" className="wordmark" aria-label="NOIR home">NOIR<span>®</span></Link>
      <nav className={open ? "main-nav is-open" : "main-nav"}>
        <Link to="/explore" onClick={() => setOpen(false)}>Discover</Link>
        <Link to="/communities" onClick={() => setOpen(false)}>Communities</Link>
        <Link to="/creators" onClick={() => setOpen(false)}>Creators</Link>
      </nav>
      <div className="header-actions">
        <button className="icon-button search-trigger" aria-label="Search" onClick={() => document.getElementById("discovery-search")?.scrollIntoView({ behavior: "smooth" })}><Search size={18}/></button>
        <Link className="login-link" to="/login">Sign in</Link>
        <Link className="button button-small button-gold" to="/register">Join NOIR <ArrowRight size={15}/></Link>
      </div>
      <button className="icon-button mobile-menu" aria-label="Toggle menu" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
    </div>
  </header>;
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div className="eyebrow"><span className="eyebrow-line"/>{children}</div>;
}

function SectionTitle({ eyebrow, title, action }: { eyebrow: string; title: string; action?: string }) {
  return <div className="section-title"><div><Eyebrow>{eyebrow}</Eyebrow><h2>{title}</h2></div>{action && <Link to="/explore" className="text-link">{action}<ArrowRight size={16}/></Link>}</div>;
}

function ListingCard({ item, index }: { item: Listing; index: number }) {
  return <article className="listing-card">
    <div className={`card-art art-${item.tone}`}>
      <span className="art-index">0{index + 1}</span>
      <span className="art-orbit orbit-one"/><span className="art-orbit orbit-two"/>
      <span className="art-monogram">{item.title.split(" ").map(x => x[0]).slice(0,2).join("")}</span>
      <span className="art-caption">NOIR / SELECTED</span>
      <button className="save-button" aria-label="Save listing"><Bookmark size={16}/></button>
    </div>
    <div className="card-copy"><div className="card-meta"><span>{item.category}</span><span className="meta-dot"/> <span>{item.tag}</span></div><h3>{item.title}</h3><p>{item.description}</p><Link to="/listing/preview" className="card-link">Explore <ArrowUpRightIcon/></Link></div>
  </article>;
}
function ArrowUpRightIcon() { return <ArrowDownRight size={16} className="diagonal-arrow"/>; }

function HomePage() {
  const [query, setQuery] = useState("");
  const [ageAccepted, setAgeAccepted] = useState(false);
  return <>
    <main>
      <section className="hero shell">
        <div className="hero-copy">
          <Eyebrow>AN INDEPENDENT DISCOVERY COMMUNITY</Eyebrow>
          <h1>Find your<br/><em>next</em> something.</h1>
          <p className="hero-description">A more considered way to discover communities, creators and destinations worth your time.</p>
          <div className="hero-actions"><Link to="/explore" className="button button-gold">Start exploring <ArrowRight size={17}/></Link><Link to="/communities" className="quiet-link">Explore communities <ArrowDownRight size={16}/></Link></div>
          <div className="hero-proof"><span className="proof-icon"><ShieldCheck size={15}/></span><span>Curated links. Independent voices. Clear choices.</span></div>
        </div>
        <div className="hero-visual" aria-label="Abstract NOIR editorial artwork">
          <div className="hero-visual-top"><span>VOL. 01 — THE DISCOVERY ISSUE</span><span>EST. 2026</span></div>
          <div className="hero-sculpture"><div className="sculpture-ring ring-a"/><div className="sculpture-ring ring-b"/><div className="sculpture-core">N</div><div className="sculpture-glow"/></div>
          <div className="hero-visual-bottom"><span>BEYOND THE ORDINARY</span><span>01 / 04</span></div>
        </div>
      </section>

      <section className="search-section shell" id="discovery-search">
        <div className="search-label"><Eyebrow>THE DISCOVERY DESK</Eyebrow><span>What are you looking for?</span></div>
        <form className="discovery-search" onSubmit={e => { e.preventDefault(); window.location.href = `/explore?q=${encodeURIComponent(query)}`; }}>
          <Search size={20}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search creators, communities and more..." aria-label="Search NOIR"/><button className="button button-gold" type="submit">Search <ArrowRight size={16}/></button>
        </form>
        <div className="popular-searches"><span>POPULAR:</span><Link to="/explore">Independent creators</Link><Link to="/communities">Communities</Link><Link to="/explore">New discoveries</Link></div>
      </section>

      <section className="content-section shell">
        <SectionTitle eyebrow="A GOOD PLACE TO BEGIN" title="The NOIR selection" action="View all discoveries"/>
        <div className="feature-grid">{featured.map((item, i) => <ListingCard key={item.title} item={item} index={i}/>)}</div>
      </section>

      <section className="manifesto-band">
        <div className="shell manifesto-inner"><Eyebrow>LESS SCROLLING. MORE DISCOVERING.</Eyebrow><p>Good things are out there.<br/><em>Let's find them.</em></p><Link to="/about" className="text-link">The NOIR point of view <ArrowRight size={16}/></Link></div>
      </section>

      <section className="content-section shell trending-section">
        <SectionTitle eyebrow="WHAT'S GETTING NOTICED" title="Trending discoveries" action="Explore everything"/>
        <div className="trending-grid">{trending.map((item, i) => <ListingCard key={item.title} item={item} index={i}/>)}</div>
      </section>

      <section className="community-cta shell"><div className="cta-symbol"><Users size={27}/></div><div><Eyebrow>YOUR PEOPLE ARE OUT THERE</Eyebrow><h2>Discovery is better<br/>when it's shared.</h2><p>Join the conversation, save what you love and build your own corner of NOIR.</p></div><Link to="/register" className="button button-outline">Become a member <ArrowRight size={17}/></Link></section>
    </main>
    <footer className="site-footer"><div className="shell footer-main"><div><Link to="/" className="wordmark footer-logo">NOIR<span>®</span></Link><p>An independent guide to the<br/>interesting corners of the internet.</p></div><div className="footer-links"><div><b>EXPLORE</b><Link to="/explore">Discover</Link><Link to="/communities">Communities</Link><Link to="/creators">Creators</Link></div><div><b>NOIR</b><Link to="/about">About</Link><Link to="/guidelines">Guidelines</Link><Link to="/contact">Contact</Link></div><div><b>INFORMATION</b><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/affiliate-disclosure">Affiliate disclosure</Link></div></div></div><div className="shell footer-bottom"><span>© 2026 NOIR. All rights reserved.</span><span>INDEPENDENT BY DESIGN.</span></div></footer>
    {!ageAccepted && <div className="age-notice"><div><span className="age-mark">18+</span><div><strong>Adults only</strong><p>NOIR is intended for adults aged 18 and over. By continuing, you confirm that you meet the minimum age required in your location.</p></div></div><button onClick={() => setAgeAccepted(true)} className="button button-gold">I am 18 or older <Check size={16}/></button></div>}
  </>;
}

function SimplePage({ title, description }: { title: string; description: string }) {
  return <main className="simple-page shell"><Eyebrow>THE NOIR DIRECTORY</Eyebrow><h1>{title}</h1><p>{description}</p><Link to="/" className="button button-gold">Back to home <ArrowRight size={16}/></Link></main>;
}

export default function App() {
  return <><Header/><Routes>
    <Route path="/" element={<HomePage/>}/>
    <Route path="/explore" element={<SimplePage title="Discover something different." description="A curated directory of independent destinations is coming into focus. Explore the NOIR selection from the homepage."/>}/>
    <Route path="/communities" element={<SimplePage title="Find your people." description="Explore communities built around shared interests, conversation and discovery."/>}/>
    <Route path="/creators" element={<SimplePage title="Meet independent creators." description="A considered directory of creator profiles and their official destinations."/>}/>
    <Route path="/login" element={<SimplePage title="Welcome back." description="Member sign-in will be connected when authentication is configured."/>}/>
    <Route path="/register" element={<SimplePage title="A place in NOIR." description="Create your member account when registration is enabled."/>}/>
    <Route path="*" element={<SimplePage title="Page not found." description="That destination is not part of this edition."/>}/>
  </Routes></>;
}