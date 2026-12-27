import { createContext, useContext, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Bookmark, Check, Compass, LogOut, Menu, Search, ShieldCheck, Users, X } from "lucide-react";
import type { Session, User } from "@supabase/supabase-js";
import { isOfflinePreview, isSupabaseConfigured, supabase } from "./lib/supabase";

type AuthValue = { user: User | null; session: Session | null; role: string; loading: boolean; refreshRole: () => Promise<void> };
const AuthContext = createContext<AuthValue>({ user: null, session: null, role: "visitor", loading: true, refreshRole: async () => {} });
function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState("visitor");
  const [loading, setLoading] = useState(true);
  const refreshRole = async () => {
    if (!supabase) { setRole("visitor"); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setRole("visitor"); return; }
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
    setRole(data?.role ?? "member");
  };
  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (data.session?.user) await refreshRole();
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      window.setTimeout(() => { void refreshRole(); }, 0);
      setLoading(false);
    });
    return () => listener.subscription.unsubscribe();
  }, []);
  const value = useMemo(() => ({ user: session?.user ?? null, session, role, loading, refreshRole }), [session, role, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
const useAuth = () => useContext(AuthContext);

type Listing = { id: string; title: string; slug: string; description: string; thumbnail_url: string | null; verification_status: string; category?: { name: string } | null; };
const palettes = ["plum", "copper", "blue", "wine", "amber", "forest"];
const demoCards = [
  { title: "The After Hours Edit", category: "Curated collection", description: "A considered guide to independent spaces and late-night culture.", tag: "EDITOR'S PICK", tone: "plum" },
  { title: "Creator Conversations", category: "Community", description: "Thoughtful discussions with people shaping digital culture.", tag: "COMMUNITY", tone: "copper" },
  { title: "Independent Discoveries", category: "Directory", description: "Explore verified destinations beyond the usual algorithm.", tag: "NEW & NOTED", tone: "blue" }
];

function Eyebrow({ children }: { children: ReactNode }) { return <div className="eyebrow"><span className="eyebrow-line"/>{children}</div>; }
function Header() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const close = () => setOpen(false);
  return <header className="site-header"><div className="header-inner">
    <Link to="/" className="wordmark" aria-label="NOIR home">NOIR<span>®</span></Link>
    <nav className={open ? "main-nav is-open" : "main-nav"}>
      <Link to="/explore" onClick={close}>Discover</Link><Link to="/communities" onClick={close}>Communities</Link><Link to="/creators" onClick={close}>Creators</Link>
    </nav>
    <div className="header-actions"><Link className="icon-button search-trigger" to="/explore" aria-label="Search"><Search size={18}/></Link>
      {user ? <Link className="login-link" to="/dashboard">My NOIR</Link> : <Link className="login-link" to="/login">Sign in</Link>}
      <Link className="button button-small button-gold" to={user ? "/dashboard" : "/register"}>{user ? "Dashboard" : "Join NOIR"} <ArrowRight size={15}/></Link>
    </div>
    <button className="icon-button mobile-menu" aria-label="Toggle menu" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
  </div></header>;
}
function Footer() { return <footer className="site-footer"><div className="shell footer-main"><div><Link to="/" className="wordmark footer-logo">NOIR<span>®</span></Link><p>An independent guide to the<br/>interesting corners of the internet.</p></div><div className="footer-links">
  <div><b>EXPLORE</b><Link to="/explore">Discover</Link><Link to="/communities">Communities</Link><Link to="/creators">Creators</Link></div>
  <div><b>NOIR</b><Link to="/about">About</Link><Link to="/guidelines">Guidelines</Link><Link to="/contact">Contact</Link></div>
  <div><b>INFORMATION</b><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/dmca">Rights & takedowns</Link><Link to="/affiliate-disclosure">Affiliate disclosure</Link></div>
</div></div><div className="shell footer-bottom"><span>© 2026 NOIR. All rights reserved.</span><span>INDEPENDENT BY DESIGN.</span></div></footer>; }
function AgeNotice() {
  const [accepted, setAccepted] = useState(() => sessionStorage.getItem("noir-age-confirmed") === "yes");
  if (accepted) return null;
  return <div className="age-notice"><div><span className="age-mark">18+</span><div><strong>Adults only</strong><p>NOIR is intended for adults aged 18 and over. Continuing confirms that you meet the minimum age required where you live. This self-declaration is not formal age verification.</p></div></div><button onClick={() => { sessionStorage.setItem("noir-age-confirmed", "yes"); setAccepted(true); }} className="button button-gold">I am 18 or older <Check size={16}/></button></div>;
}
function ListingCard({ item, index, saved, onSave }: { item: Listing | typeof demoCards[number]; index: number; saved?: boolean; onSave?: () => void }) {
  const title = item.title; const category = "category" in item && item.category && typeof item.category === "object" ? item.category.name : ("category" in item && typeof item.category === "string" ? item.category : "Discovery");
  const description = item.description; const tone = palettes[index % palettes.length];
  const destination = "slug" in item ? `/listing/${item.slug}` : "/explore";
  return <article className="listing-card"><div className={`card-art art-${tone}`}>
    {"thumbnail_url" in item && item.thumbnail_url ? <img src={item.thumbnail_url} alt="" className="listing-thumb"/> : <><span className="art-index">0{index + 1}</span><span className="art-orbit orbit-one"/><span className="art-orbit orbit-two"/><span className="art-monogram">{title.split(" ").map(x => x[0]).slice(0,2).join("")}</span><span className="art-caption">NOIR / SELECTED</span></>}
    {onSave && <button className={saved ? "save-button is-saved" : "save-button"} aria-label={saved ? "Remove bookmark" : "Save listing"} onClick={onSave}><Bookmark size={16} fill={saved ? "currentColor" : "none"}/></button>}
  </div><div className="card-copy"><div className="card-meta"><span>{category || "Discovery"}</span><span className="meta-dot"/><span>CURATED</span></div><h3>{title}</h3><p>{description}</p><Link to={destination} className="card-link">Explore <ArrowUpRight size={16}/></Link></div></article>;
}
type ForumBoard = { id:string; name:string; slug:string; description:string };
type ForumTopic = { id:string; title:string; created_at:string; community_id:string };

function HomePage() {
  const {user,loading:authLoading}=useAuth();
  const [query,setQuery]=useState("");
  const [boards,setBoards]=useState<ForumBoard[]>([]);
  const [topics,setTopics]=useState<ForumTopic[]>([]);
  const [joined,setJoined]=useState<string[]>([]);
  const [loading,setLoading]=useState(Boolean(supabase));
  const [error,setError]=useState("");
  useEffect(()=>{
    if(authLoading)return;
    let active=true;
    const load=async()=>{
      if(!supabase){setLoading(false);return;}
      setLoading(true);setError("");
      const {data,error:boardError}=await supabase.from("communities").select("id,name,slug,description").eq("is_published",true).order("name");
      if(!active)return;
      if(boardError){setError("The forum directory could not be loaded.");setLoading(false);return;}
      const list=(data??[]) as ForumBoard[];setBoards(list);
      if(user){
        const {data:members,error:memberError}=await supabase.from("community_members").select("community_id").eq("user_id",user.id);
        if(!active)return;
        if(memberError){setError("Your community activity could not be loaded.");setLoading(false);return;}
        const ids=(members??[]).map(x=>x.community_id);setJoined(ids);
        if(ids.length){
          const {data:recent,error:topicError}=await supabase.from("discussions").select("id,title,created_at,community_id").in("community_id",ids).eq("is_hidden",false).order("created_at",{ascending:false}).limit(8);
          if(!active)return;
          if(topicError)setError("Your recent discussions could not be loaded.");
          setTopics((recent??[]) as ForumTopic[]);
        }else setTopics([]);
      }else{setJoined([]);setTopics([]);}
      if(active)setLoading(false);
    };
    void load();return()=>{active=false;};
  },[user?.id,authLoading]);
  const boardById=(id:string)=>boards.find(board=>board.id===id);
  return <main className="shell forum-home">
    <section className="forum-heading">
      <div><Eyebrow>NOIR / COMMUNITY & DISCOVERY</Eyebrow><h1>Discover your <em>community.</em></h1><p>Explore curated adult communities, official destinations and member conversations.</p></div>
      <form className="forum-search" onSubmit={e=>{e.preventDefault();window.location.href=`/explore?q=${encodeURIComponent(query.trim())}`;}}><Search size={18}/><input aria-label="Search discoveries" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search discoveries…"/><button className="button button-gold">Search</button></form>
    </section>
    {!user&&!authLoading&&<section className="forum-welcome"><div><strong>Welcome to NOIR.</strong><p>Browse public community previews and curated listings. Create an account to join discussions and save discoveries.</p></div><Link className="button button-gold" to="/register">Create account <ArrowRight size={16}/></Link></section>}
    <nav className="forum-quick" aria-label="Explore NOIR"><Link to="/communities"><Users size={18}/> Communities</Link><Link to="/explore"><Compass size={18}/> Discoveries</Link><Link to="/creators"><ShieldCheck size={18}/> Creators</Link><Link to="/guidelines">Community guidelines</Link></nav>
    <div className="forum-layout">
      <section className="forum-main"><div className="forum-section-heading"><div><Eyebrow>EXPLORE THE COMMUNITY</Eyebrow><h2>Forum boards</h2><p>Browse a space, then join to read and participate in discussions.</p></div><Link className="text-link" to="/communities">All communities <ArrowRight size={16}/></Link></div>
        {loading?<p className="muted-copy">Loading forum boards…</p>:error&&boards.length===0?<div className="forum-empty" role="alert">{error}</div>:boards.length?<div className="forum-board-list">{boards.map(board=><Link to={`/community/${board.slug}`} className="forum-board" key={board.id}><span className="forum-board-icon"><Users size={21}/></span><span className="forum-board-content"><strong>{board.name}</strong><span>{board.description||"Explore this community."}</span></span><span className="forum-board-status">{joined.includes(board.id)?"Joined":"View board"} <ArrowRight size={15}/></span></Link>)}</div>:<div className="forum-empty"><Users size={24}/><div><strong>No boards published yet.</strong><p>Community boards will appear here when an administrator publishes them.</p></div></div>}
      </section>
      <aside className="forum-sidebar"><div className="forum-side-card"><Eyebrow>MEMBER ACTIVITY</Eyebrow><h2>Recent discussions</h2>{!user?<><p>Sign in to see recent discussions in communities you join.</p><Link className="button button-outline" to="/login">Sign in</Link></>:loading?<p>Loading activity…</p>:topics.length?<div className="forum-topic-list">{topics.map(topic=>{const board=boardById(topic.community_id);return board?<Link to={`/community/${board.slug}/topic/${topic.id}`} key={topic.id}><strong>{topic.title}</strong><span>{board.name} · {new Date(topic.created_at).toLocaleDateString()}</span></Link>:null;})}</div>:<><p>{joined.length?"There are no discussions in your communities yet.":"Join a community to see its recent discussions here."}</p><Link className="text-link" to="/communities">Explore communities <ArrowRight size={15}/></Link></>}</div>
      <div className="forum-side-card forum-side-note"><ShieldCheck size={20}/><h2>Discover with care</h2><p>NOIR features curated listings and official destination links. Community participation requires an account.</p><Link className="text-link" to="/guidelines">Read the guidelines <ArrowRight size={15}/></Link></div></aside>
    </div>
    <section className="forum-discover"><div><Eyebrow>CURATED DIRECTORY</Eyebrow><h2>Explore official destinations.</h2><p>Browse creator profiles and listings selected for the NOIR directory.</p></div><Link className="button button-outline" to="/explore">Browse discoveries <ArrowRight size={16}/></Link></section>
  </main>;
}
function AuthPage({ mode }: { mode: "login" | "register" }) {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [username,setUsername]=useState(""); const [message,setMessage]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false); const navigate=useNavigate();
  const submit=async(e:FormEvent)=>{e.preventDefault();setError("");setMessage("");if(!supabase){setError("Supabase is not configured. Add your project settings to .env.local and restart the app.");return;}setBusy(true);
    try { if(mode==="register"){const {data,error:err}=await supabase.auth.signUp({email,password,options:{data:{username,display_name:username}}});if(err)throw err;if(data.session){navigate("/dashboard");}else{setMessage("Account created. Check your email for the confirmation link, then sign in.");}}else{const {error:err}=await supabase.auth.signInWithPassword({email,password});if(err)throw err;navigate("/dashboard");}}
    catch(err){setError(err instanceof Error?err.message:"Something went wrong. Please try again.");}finally{setBusy(false);}
  };
  return <main className="auth-wrap shell"><div className="auth-panel"><Eyebrow>THE NOIR MEMBERSHIP</Eyebrow><h1>{mode==="login"?"Welcome back.":"Make yourself at home."}</h1><p>{mode==="login"?"Sign in to continue to your saved discoveries and communities.":"Create an account to save discoveries and join conversations."}</p>
    {!isSupabaseConfigured && <div className="notice-inline">Database connection is not configured in this runtime. Authentication will become available after environment setup.</div>}
    <form className="auth-form" onSubmit={submit}>{mode==="register"&&<label>Username<input required minLength={3} maxLength={24} value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" placeholder="your_username"/></label>}
      <label>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com"/></label>
      <label>Password<input required type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="login"?"current-password":"new-password"} placeholder="At least 8 characters"/></label>
      {error&&<p className="form-error" role="alert">{error}</p>}{message&&<p className="form-success" role="status">{message}</p>}
      <button className="button button-gold auth-submit" disabled={busy}>{busy?"Please wait…":mode==="login"?"Sign in":"Create account"} <ArrowRight size={16}/></button>
    </form>{mode==="login"&&<p className="auth-switch"><Link to="/forgot-password">Forgot password?</Link></p>}<p className="auth-switch">{mode==="login"?"New to NOIR?":"Already a member?"} <Link to={mode==="login"?"/register":"/login"}>{mode==="login"?"Create an account":"Sign in"}</Link></p>
  </div></main>;
}
function PasswordRecovery({ reset=false }: { reset?: boolean }) {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [message,setMessage]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  const submit=async(e:FormEvent)=>{e.preventDefault();setError("");setMessage("");if(!supabase){setError("Account services are unavailable in local visual preview.");return;}setBusy(true);
    try {
      if(reset){const {error:err}=await supabase.auth.updateUser({password});if(err)throw err;setMessage("Password updated. You can now sign in.");}
      else {const {error:err}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/reset-password`});if(err)throw err;setMessage("If an account exists for that address, check your email for a reset link.");}
    }catch(err){setError(err instanceof Error?err.message:"Unable to complete the request.");}finally{setBusy(false);}
  };
  return <main className="auth-wrap shell"><div className="auth-panel"><Eyebrow>ACCOUNT RECOVERY</Eyebrow><h1>{reset?"Choose a new password.":"Reset your password."}</h1><p>{reset?"Enter a new password for your account.":"We will send a reset link to your email address."}</p><form className="auth-form" onSubmit={submit}>{reset?<label>New password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></label>:<label>Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>}{error&&<p className="form-error" role="alert">{error}</p>}{message&&<p className="form-success" role="status">{message}</p>}<button className="button button-gold auth-submit" disabled={busy}>{busy?"Please wait…":reset?"Update password":"Send reset link"}</button></form><p className="auth-switch"><Link to="/login">Back to sign in</Link></p></div></main>;
}
function Protected({ children, admin=false }: { children: ReactNode; admin?: boolean }) {
  const {user,role,loading}=useAuth();
  if(loading)return <main className="simple-page shell"><p>Loading your NOIR account…</p></main>;
  if(!user)return <Navigate to="/login" replace/>;
  if(admin && role!=="admin")return <Navigate to="/dashboard" replace/>;
  return <>{children}</>;
}
function Dashboard() {
  const {user,role}=useAuth(); const [saved,setSaved]=useState<Listing[]>([]); const [error,setError]=useState("");
  useEffect(()=>{let active=true;const load=async()=>{if(!supabase||!user)return;const {data,error:err}=await supabase.from("bookmarks").select("listing:listings(id,title,slug,description,thumbnail_url,verification_status,category:categories(name))").eq("user_id",user.id);if(active){if(err)setError(err.message);else setSaved((data??[]).map((x:any)=>x.listing).filter(Boolean));}};void load();return()=>{active=false;};},[user]);
  const signOut=async()=>{await supabase?.auth.signOut();};
  return <main className="shell member-page"><div className="member-heading"><div><Eyebrow>YOUR NOIR</Eyebrow><h1>Your space.</h1><p>Signed in as {user?.email}</p></div><button className="button button-outline" onClick={signOut}><LogOut size={16}/> Sign out</button></div>
    <div className="member-stats"><div><span>MEMBERSHIP</span><strong>{role.toUpperCase()}</strong></div><div><span>SAVED DISCOVERIES</span><strong>{saved.length}</strong></div></div>
    <div className="section-title"><div><Eyebrow>YOUR COLLECTION</Eyebrow><h2>Saved discoveries</h2></div><Link to="/explore" className="text-link">Find more <ArrowRight size={16}/></Link></div>
    {error&&<p className="form-error">{error}</p>}{saved.length? <div className="feature-grid">{saved.map((item,i)=><ListingCard key={item.id} item={item} index={i}/>)}</div>:<div className="empty-state"><Bookmark size={24}/><h3>Your collection starts here.</h3><p>Save listings while you explore and they will appear in this space.</p><Link to="/explore" className="button button-gold">Discover NOIR <ArrowRight size={16}/></Link></div>}
    {role==="admin"&&<Link to="/admin" className="admin-shortcut">Open publishing studio <ArrowUpRight size={16}/></Link>}
  </main>;
}
function ExplorePage() {
  const [params,setParams]=useSearchParams(); const searchQuery=params.get("q")??""; const [query,setQuery]=useState(searchQuery); const [listings,setListings]=useState<Listing[]>([]); const [saved,setSaved]=useState<string[]>([]); const [loading,setLoading]=useState(true); const [error,setError]=useState(""); const {user}=useAuth();
  useEffect(()=>{let active=true;const load=async()=>{if(!supabase){setLoading(false);return;}let req=supabase.from("listings").select("id,title,slug,description,thumbnail_url,verification_status,category:categories(name)").eq("publication_status","published").order("published_at",{ascending:false});if(searchQuery.trim())req=req.textSearch("search_vector",searchQuery.trim(),{type:"websearch",config:"english"});const {data,error:err}=await req;if(active){if(err){setError(err.message);setListings([]);}else{setError("");setListings((data??[]) as unknown as Listing[]);}setLoading(false);}};setLoading(true);void load();return()=>{active=false;};},[searchQuery]);
  useEffect(()=>{setQuery(searchQuery);},[searchQuery]);
  useEffect(()=>{let active=true;const load=async()=>{if(!supabase||!user)return;const {data}=await supabase.from("bookmarks").select("listing_id").eq("user_id",user.id);if(active)setSaved((data??[]).map(x=>x.listing_id));};void load();return()=>{active=false;};},[user]);
  const search=(e:FormEvent)=>{e.preventDefault();setParams(query?{q:query}:{})};
  const toggle=async(id:string)=>{if(!user){window.location.href="/login";return;}if(!supabase)return;const exists=saved.includes(id);if(exists){const {error:err}=await supabase.from("bookmarks").delete().eq("listing_id",id).eq("user_id",user.id);if(!err)setSaved(s=>s.filter(x=>x!==id));}else{const {error:err}=await supabase.from("bookmarks").insert({listing_id:id,user_id:user.id});if(!err)setSaved(s=>[...s,id]);}};
  return <main className="shell directory-page"><div className="directory-heading"><Eyebrow>THE NOIR DIRECTORY</Eyebrow><h1>Discover something<br/><em>different.</em></h1><p>Curated independent destinations. Clear official links. No scraped or rehosted content.</p></div>
    <form className="directory-search" onSubmit={search}><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search the directory…"/><button className="button button-gold">Search</button></form>
    <div className="directory-meta"><span>{loading?"Loading…":`${listings.length} published discoveries`}</span><span>ADMIN-CURATED · OFFICIAL DESTINATIONS</span></div>
    {error&&<div className="notice-inline" role="alert">{error}</div>}{loading?<p className="muted-copy">Loading the directory…</p>:error?null:listings.length?<div className="feature-grid">{listings.map((item,i)=><ListingCard key={item.id} item={item} index={i} saved={saved.includes(item.id)} onSave={()=>void toggle(item.id)}/>)}</div>:<div className="empty-state"><Compass size={26}/><h3>{searchQuery?"No matching discoveries.":isSupabaseConfigured?"The directory is being curated.":"Connect NOIR to start exploring."}</h3><p>{searchQuery?"Try another search term.":isSupabaseConfigured?"New discoveries will appear here after an administrator verifies and publishes them.":"The public directory will load published listings from your Supabase project."}</p></div>}
  </main>;
}
function CommunitiesPage(){
  const {user}=useAuth();
  const [communities,setCommunities]=useState<any[]>([]);
  const [joined,setJoined]=useState<string[]>([]);
  const [loading,setLoading]=useState(true);
  const [message,setMessage]=useState("");
  useEffect(()=>{let active=true;const load=async()=>{if(!supabase){setLoading(false);return;}const {data}=await supabase.from("communities").select("id,name,slug,description,cover_url").eq("is_published",true).order("created_at",{ascending:false});if(active)setCommunities(data??[]);if(user){const {data:members}=await supabase.from("community_members").select("community_id").eq("user_id",user.id);if(active)setJoined((members??[]).map(x=>x.community_id));}setLoading(false);};void load();return()=>{active=false;};},[user]);
  const toggle=async(id:string)=>{if(!user){window.location.href="/login";return;}if(!supabase)return;setMessage("");if(joined.includes(id)){const {error}=await supabase.from("community_members").delete().eq("community_id",id).eq("user_id",user.id);if(error)setMessage(error.message);else setJoined(s=>s.filter(x=>x!==id));}else{const {error}=await supabase.from("community_members").insert({community_id:id,user_id:user.id,member_role:"member"});if(error)setMessage(error.message);else setJoined(s=>[...s,id]);}};
  return <main className="shell directory-page"><div className="directory-heading"><Eyebrow>FIND YOUR PEOPLE</Eyebrow><h1>Communities<br/><em>worth joining.</em></h1><p>Member spaces built around shared interests, recommendations and respectful conversation.</p></div>
    {message&&<div className="notice-inline">{message}</div>}
    {loading?<p className="muted-copy">Loading communities…</p>:communities.length?<div className="forum-board-list">{communities.map(community=><article className="forum-board" key={community.id}><span className="forum-board-icon"><Users size={21}/></span><div className="forum-board-content"><Link to={`/community/${community.slug}`}><strong>{community.name}</strong></Link><span>{community.description||"Explore this community."}</span></div><div className="forum-board-actions"><Link className="text-link" to={`/community/${community.slug}`}>View board <ArrowRight size={15}/></Link><button className="button button-outline" onClick={()=>void toggle(community.id)}>{joined.includes(community.id)?"Leave":"Join"}</button></div></article>)}</div>:<div className="empty-state"><Users size={26}/><h3>No boards published yet.</h3><p>Community spaces will appear here after an administrator reviews and publishes them.</p></div>}
  </main>;
}
type ForumDiscussion = {id:string;title:string;body:string;created_at:string;author_id:string;is_pinned:boolean;replyCount:number};
type ForumCommunity = {id:string;name:string;slug:string;description:string};
function CommunityDetail(){
  const {slug=""}=useParams();const {user,loading:authLoading}=useAuth();
  const [community,setCommunity]=useState<ForumCommunity|null>(null);const [joined,setJoined]=useState(false);const [discussions,setDiscussions]=useState<ForumDiscussion[]>([]);
  const [title,setTitle]=useState("");const [body,setBody]=useState("");const [filter,setFilter]=useState("");const [sort,setSort]=useState("newest");const [loading,setLoading]=useState(true);const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
  const loadDiscussions=async(id:string)=>{if(!supabase)return;const {data,error}=await supabase.from("discussions").select("id,title,body,created_at,author_id,is_pinned").eq("community_id",id).eq("is_hidden",false).order("created_at",{ascending:false}).limit(50);if(error){setMessage(error.message);return;}const client=supabase;const rows=await Promise.all((data??[]).map(async d=>{const {count,error:countError}=await client.from("comments").select("id",{count:"exact",head:true}).eq("discussion_id",d.id).eq("is_hidden",false);return {...d,replyCount:countError?-1:count??0};}));setDiscussions(rows);};
  useEffect(()=>{if(authLoading)return;let active=true;setLoading(true);setJoined(false);setDiscussions([]);setCommunity(null);setMessage("");const load=async()=>{if(!supabase){if(active)setLoading(false);return;}const {data,error}=await supabase.from("communities").select("id,name,slug,description").eq("slug",slug).eq("is_published",true).maybeSingle();if(!active)return;if(error){setMessage(error.message);setLoading(false);return;}setCommunity(data);if(data&&user){const {data:member,error:memberError}=await supabase.from("community_members").select("community_id").eq("community_id",data.id).eq("user_id",user.id).maybeSingle();if(!active)return;if(memberError)setMessage(memberError.message);else if(member){setJoined(true);await loadDiscussions(data.id);}}if(active)setLoading(false);};void load();return()=>{active=false;};},[slug,user?.id,authLoading]);
  const membership=async(leave:boolean)=>{if(!user){window.location.href="/login";return;}if(!supabase||!community||busy)return;setBusy(true);setMessage("");const result=leave?await supabase.from("community_members").delete().eq("community_id",community.id).eq("user_id",user.id):await supabase.from("community_members").insert({community_id:community.id,user_id:user.id,member_role:"member"});if(result.error)setMessage(result.error.message);else{setJoined(!leave);if(leave)setDiscussions([]);else await loadDiscussions(community.id);}setBusy(false);};
  const createDiscussion=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!community||!user||busy)return;const cleanTitle=title.trim(),cleanBody=body.trim();if(cleanTitle.length<3||!cleanBody){setMessage("Enter a title and message.");return;}setBusy(true);setMessage("");const {error}=await supabase.from("discussions").insert({community_id:community.id,author_id:user.id,title:cleanTitle,body:cleanBody});if(error)setMessage(error.message);else{setTitle("");setBody("");setMessage("Discussion posted.");await loadDiscussions(community.id);}setBusy(false);};
  const visible=discussions.filter(d=>d.title.toLowerCase().includes(filter.trim().toLowerCase())).sort((x,y)=>Number(y.is_pinned)-Number(x.is_pinned)||(sort==="oldest"?Date.parse(x.created_at)-Date.parse(y.created_at):Date.parse(y.created_at)-Date.parse(x.created_at)));
  if(loading)return <main className="shell simple-page"><p>Loading community…</p></main>;
  if(!community)return <main className="shell simple-page"><h1>Community unavailable.</h1>{message&&<p role="alert">{message}</p>}<Link to="/communities" className="button button-gold">Back to communities</Link></main>;
  return <main className="shell community-detail"><Link className="text-link" to="/communities">← All boards</Link><Eyebrow>NOIR / COMMUNITY</Eyebrow><h1>{community.name}</h1><p className="community-description">{community.description}</p><div className="community-detail-actions"><button disabled={busy} className={joined?"button button-outline":"button button-gold"} onClick={()=>void membership(joined)}>{joined?"Leave community":"Join to participate"}</button></div>{message&&<div className="notice-inline" role="status">{message}</div>}
  {joined?<><section className="discussion-feed"><div className="section-title"><div><Eyebrow>MEMBER CONVERSATIONS</Eyebrow><h2>Discussions</h2><p className="muted-copy">Showing up to 50 recent discussions.</p></div></div><div className="topic-filters"><label>Search topics<input type="search" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Filter by title"/></label><label>Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label></div>{visible.length?<div className="topic-list">{visible.map(d=><Link key={d.id} to={`/community/${community.slug}/topic/${d.id}`} className="topic-row"><span className="topic-title"><strong>{d.is_pinned?"Pinned · ":""}{d.title}</strong><span>Started {new Date(d.created_at).toLocaleDateString()}</span></span><span className="topic-replies">{d.replyCount<0?"Replies unavailable":`${d.replyCount} ${d.replyCount===1?"reply":"replies"}`}</span><ArrowRight size={16}/></Link>)}</div>:<div className="empty-state"><h3>{filter?"No matching discussions.":"Be the first to start a conversation."}</h3><p>{filter?"Try another title.":"Thoughtful recommendations and respectful discussion make this space useful."}</p></div>}</section><section className="discussion-compose"><Eyebrow>START A CONVERSATION</Eyebrow><h2>Start a topic</h2><form onSubmit={createDiscussion}><label>Topic title<input required minLength={3} maxLength={180} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Discussion title"/></label><label>Message<textarea required minLength={1} maxLength={10000} rows={4} value={body} onChange={e=>setBody(e.target.value)} placeholder="Share a thought or recommendation…"/></label><button disabled={busy} className="button button-gold">{busy?"Posting…":"Post discussion"} <ArrowRight size={15}/></button></form></section></>:<div className="empty-state"><Users size={26}/><h3>Join this community to take part.</h3><p>Membership unlocks discussions and replies.</p></div>}</main>;
}
function TopicPage(){
  const {slug="",topicId=""}=useParams();const {user,loading:authLoading}=useAuth();const [board,setBoard]=useState<ForumCommunity|null>(null);const [topic,setTopic]=useState<{id:string;title:string;body:string;created_at:string}|null>(null);const [comments,setComments]=useState<{id:string;body:string;created_at:string}[]>([]);const [draft,setDraft]=useState("");const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [busy,setBusy]=useState(false);const [allowed,setAllowed]=useState(false);
  const loadReplies=async(id:string)=>{if(!supabase)return;const {data,error:err}=await supabase.from("comments").select("id,body,created_at").eq("discussion_id",id).eq("is_hidden",false).order("created_at",{ascending:true}).limit(500);if(err)setError(err.message);else setComments(data??[]);};
  useEffect(()=>{if(authLoading)return;let active=true;setLoading(true);setAllowed(false);setTopic(null);setBoard(null);setComments([]);setError("");const load=async()=>{if(!supabase){if(active)setLoading(false);return;}const {data:b,error:be}=await supabase.from("communities").select("id,name,slug,description").eq("slug",slug).eq("is_published",true).maybeSingle();if(!active)return;if(be){setError(be.message);setLoading(false);return;}setBoard(b);if(!b||!user){setLoading(false);return;}const {data:member,error:me}=await supabase.from("community_members").select("community_id").eq("community_id",b.id).eq("user_id",user.id).maybeSingle();if(!active)return;if(me){setError(me.message);setLoading(false);return;}if(!member){setLoading(false);return;}setAllowed(true);const {data:t,error:te}=await supabase.from("discussions").select("id,title,body,created_at").eq("community_id",b.id).eq("id",topicId).eq("is_hidden",false).maybeSingle();if(!active)return;if(te)setError(te.message);else if(t){setTopic(t);await loadReplies(t.id);}if(active)setLoading(false);};void load();return()=>{active=false;};},[slug,topicId,user?.id,authLoading]);
  const reply=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!user||!topic||busy)return;const body=draft.trim();if(!body){setError("Enter a reply.");return;}setBusy(true);setError("");const {error:err}=await supabase.from("comments").insert({discussion_id:topic.id,author_id:user.id,body});if(err)setError(err.message);else{setDraft("");await loadReplies(topic.id);}setBusy(false);};
  if(loading)return <main className="shell simple-page"><p>Loading discussion…</p></main>;
  if(!board)return <main className="shell simple-page"><h1>Board unavailable.</h1>{error&&<p role="alert">{error}</p>}<Link to="/communities">All boards</Link></main>;
  if(!allowed)return <main className="shell simple-page"><Eyebrow>MEMBERS ONLY</Eyebrow><h1>Join to read discussions.</h1>{error&&<p role="alert">{error}</p>}<Link className="button button-gold" to={user?`/community/${slug}`:"/login"}>{user?"View board":"Sign in"}</Link></main>;
  if(!topic)return <main className="shell simple-page"><h1>Discussion unavailable.</h1>{error&&<p role="alert">{error}</p>}<Link to={`/community/${slug}`}>Back to board</Link></main>;
  return <main className="shell community-detail"><Link className="text-link" to={`/community/${slug}`}>← {board.name}</Link><Eyebrow>MEMBER DISCUSSION</Eyebrow><h1>{topic.title}</h1><article className="discussion-card"><div className="discussion-byline">MEMBER · {new Date(topic.created_at).toLocaleDateString()}</div><p className="topic-body">{topic.body}</p></article><section className="discussion-feed"><div className="section-title"><div><Eyebrow>CONVERSATION</Eyebrow><h2>Replies</h2></div></div>{comments.length?<div className="topic-comments">{comments.map(comment=><article className="discussion-card" key={comment.id}><div className="discussion-byline">MEMBER · {new Date(comment.created_at).toLocaleDateString()}</div><p className="topic-body">{comment.body}</p></article>)}</div>:<p className="muted-copy">No replies yet. Start the conversation.</p>}<p className="muted-copy">Showing up to 500 replies.</p></section><section className="discussion-compose"><h2>Add a reply</h2><form onSubmit={reply}><label>Your reply<textarea required maxLength={5000} rows={4} value={draft} onChange={e=>setDraft(e.target.value)}/></label>{error&&<p className="form-error" role="alert">{error}</p>}<button disabled={busy} className="button button-gold">{busy?"Posting…":"Post reply"}</button></form></section></main>;
}
function CreatorsPage(){
  const [creators,setCreators]=useState<any[]>([]);const [loading,setLoading]=useState(true);
  useEffect(()=>{let active=true;const load=async()=>{if(!supabase){setLoading(false);return;}const {data}=await supabase.from("creators").select("id,name,slug,bio,avatar_url,official_url,is_verified").eq("is_published",true).order("name");if(active)setCreators(data??[]);setLoading(false);};void load();return()=>{active=false;};},[]);
  return <main className="shell directory-page"><div className="directory-heading"><Eyebrow>INDEPENDENT VOICES</Eyebrow><h1>Meet the<br/><em>creators.</em></h1><p>Discover independent creators through curated profiles and their official destinations.</p></div>
    {loading?<p className="muted-copy">Loading creators…</p>:creators.length?<div className="creator-grid">{creators.map((creator,i)=><article className="creator-card" key={creator.id}><div className={`creator-avatar art-${palettes[i%palettes.length]}`}>{creator.avatar_url?<img src={creator.avatar_url} alt=""/>:<span>{creator.name.split(" ").map((x:string)=>x[0]).slice(0,2).join("")}</span>}</div><div><h2>{creator.name} {creator.is_verified&&<ShieldCheck size={15}/>}</h2><p>{creator.bio}</p>{creator.official_url&&<a className="card-link" href={creator.official_url} target="_blank" rel="noopener noreferrer">Official destination <ArrowUpRight size={15}/></a>}</div></article>)}</div>:<div className="empty-state"><Users size={26}/><h3>Independent voices, thoughtfully selected.</h3><p>Creator profiles will appear after an administrator reviews and publishes them.</p></div>}
  </main>;
}
function ListingPage(){
  const {slug=""}=useParams();const {user}=useAuth();const [item,setItem]=useState<any>(null);const [link,setLink]=useState<any>(null);const [loading,setLoading]=useState(true);const [reportOpen,setReportOpen]=useState(false);const [reason,setReason]=useState("Rights or copyright concern");const [details,setDetails]=useState("");const [reportMessage,setReportMessage]=useState("");
  useEffect(()=>{let active=true;const load=async()=>{if(!supabase){setLoading(false);return;}const {data}=await supabase.from("listings").select("*,category:categories(name),creator:creators(name)").eq("slug",slug).eq("publication_status","published").maybeSingle();if(data){const {data:links}=await supabase.from("listing_links").select("id,label,official_url,affiliate_url").eq("listing_id",data.id).eq("is_active",true).limit(1).maybeSingle();if(active){setItem(data);setLink(links);}}setLoading(false);};void load();return()=>{active=false;};},[slug]);
  const destination = (()=>{try{const url=new URL(link?.affiliate_url||link?.official_url||"");return url.protocol==="https:" ? url.href : null;}catch{return null;}})();
  const recordClick=()=>{if(supabase&&link)void supabase.from("affiliate_clicks").insert({listing_link_id:link.id}).then(()=>{});};
  const report=async(e:FormEvent)=>{e.preventDefault();if(!user){window.location.href="/login";return;}if(!supabase||!item)return;const {error}=await supabase.from("reports").insert({reporter_id:user.id,target_type:"listing",target_id:item.id,reason,details:details.trim()});if(error)setReportMessage(error.message);else{setReportMessage("Report received. The NOIR team will review this listing.");setReportOpen(false);setDetails("");}};
  return <main className="shell detail-page">{loading?<p>Loading discovery…</p>:!item?<div className="empty-state"><h2>This discovery isn't available.</h2><Link to="/explore" className="button button-gold">Back to discover</Link></div>:<><Eyebrow>NOIR / CURATED DISCOVERY</Eyebrow><h1>{item.title}</h1><p>{item.description}</p><div className="detail-trust"><ShieldCheck size={18}/> Official destination link · Independently curated</div>{destination&&<><a className="button button-gold" href={destination} target="_blank" rel={link.affiliate_url ? "noopener noreferrer sponsored" : "noopener noreferrer"} onClick={recordClick}>{link.label||"Visit official destination"} <ArrowUpRight size={16}/></a>{link.affiliate_url&&<p className="muted-copy">Affiliate link: NOIR may earn a commission at no additional cost to you.</p>}</>}<div className="detail-actions"><button className="text-link" onClick={()=>setReportOpen(v=>!v)}>Report this listing</button></div>{reportMessage&&<p className="form-success" role="status">{reportMessage}</p>}{reportOpen&&<form className="report-form" onSubmit={report}><label>Reason<select value={reason} onChange={e=>setReason(e.target.value)}><option>Rights or copyright concern</option><option>Consent or safety concern</option><option>Suspected underage content</option><option>Broken or misleading destination</option><option>Other</option></select></label><label>Details<textarea rows={4} maxLength={2000} value={details} onChange={e=>setDetails(e.target.value)} placeholder="Describe the concern. Do not attach or send intimate material."/></label><button className="button button-gold">Submit report</button></form>}<p className="muted-copy">NOIR links to third-party destinations and does not host or reproduce their content. External sites have their own terms and privacy practices.</p></>}</main>;
}
function CommunityManager() {
  const {user}=useAuth(); const [name,setName]=useState(""); const [slug,setSlug]=useState(""); const [description,setDescription]=useState("");
  const [boards,setBoards]=useState<{id:string;name:string;slug:string;is_published:boolean}[]>([]); const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  const load=async()=>{if(!supabase)return;const {data,error}=await supabase.from("communities").select("id,name,slug,is_published").order("created_at",{ascending:false});if(error)setMessage(error.message);else setBoards(data??[]);};
  useEffect(()=>{void load();},[]);
  const create=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!user)return;setMessage("");setBusy(true);try{const cleanName=name.trim();const cleanSlug=slug.trim();if(!cleanName||!cleanSlug)throw new Error("Enter a name and URL slug.");const {error}=await supabase.from("communities").insert({name:cleanName,slug:cleanSlug,description:description.trim(),created_by:user.id,is_published:false});if(error)throw error;setName("");setSlug("");setDescription("");setMessage("Board created as a draft.");await load();}catch(err){setMessage(err instanceof Error?err.message:"Unable to create board.");}finally{setBusy(false);}};
  const toggle=async(id:string,published:boolean)=>{if(!supabase)return;setMessage("");const {error}=await supabase.from("communities").update({is_published:!published}).eq("id",id);if(error)setMessage(error.message);else{setMessage(published?"Board unpublished.":"Board published.");await load();}};
  return <section className="admin-queue"><div className="section-title"><div><Eyebrow>COMMUNITY MANAGEMENT</Eyebrow><h2>Forum boards</h2><p>Create boards as drafts, then publish them when ready.</p></div><button className="button button-outline" type="button" onClick={()=>void load()}>Refresh</button></div><form className="admin-form" onSubmit={create}><label>Board name<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label><label>URL slug<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} placeholder="example-board" value={slug} onChange={e=>setSlug(e.target.value)}/></label><label>Description<textarea rows={3} maxLength={500} value={description} onChange={e=>setDescription(e.target.value)}/></label><button className="button button-gold" disabled={busy}>{busy?"Creating…":"Create draft board"}</button></form>{message&&<p className="notice-inline" role="status">{message}</p>}{boards.length?boards.map(board=><div className="queue-row" key={board.id}><div><strong>{board.name}</strong><span>{board.slug} · {board.is_published?"published":"draft"}</span></div><button className="button button-outline" type="button" onClick={()=>void toggle(board.id,board.is_published)}>{board.is_published?"Unpublish":"Publish"}</button></div>):<p className="muted-copy">No boards have been created yet.</p>}</section>;
}
function AdminPage(){
  const [title,setTitle]=useState("");const [slug,setSlug]=useState("");const [description,setDescription]=useState("");const [officialUrl,setOfficialUrl]=useState("");const [affiliateUrl,setAffiliateUrl]=useState("");const [status,setStatus]=useState("");const [busy,setBusy]=useState(false);const [rightsConfirmed,setRightsConfirmed]=useState(false);const [queue,setQueue]=useState<any[]>([]);const [reports,setReports]=useState<any[]>([]);const {user}=useAuth();
  const loadQueue=async()=>{if(!supabase)return;const {data}=await supabase.from("listings").select("id,title,slug,publication_status,verification_status,created_at").order("created_at",{ascending:false}).limit(50);setQueue(data??[]);};
  const loadReports=async()=>{if(!supabase)return;const {data}=await supabase.from("reports").select("id,target_type,target_id,reason,details,status,created_at").in("status",["open","reviewing"]).order("created_at",{ascending:false}).limit(100);setReports(data??[]);};
  const resolveReport=async(id:string,nextStatus:"resolved"|"dismissed")=>{if(!supabase||!user)return;const {error}=await supabase.from("reports").update({status:nextStatus,reviewed_by:user.id,resolved_at:new Date().toISOString()}).eq("id",id);if(error)setStatus(error.message);else{setStatus("Report updated.");await loadReports();}};
  useEffect(()=>{void loadQueue();void loadReports();},[]);
  const submit=async(e:FormEvent)=>{e.preventDefault();setStatus("");if(!supabase||!user)return;try{const official=new URL(officialUrl);if(official.protocol!=="https:")throw new Error("Official destination must use HTTPS.");if(affiliateUrl&&new URL(affiliateUrl).protocol!=="https:")throw new Error("Affiliate destination must use HTTPS.");setBusy(true);const safeSlug=slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g,"-").replace(/^-|-$/g,"");const {error}=await supabase.rpc("create_listing_draft",{p_title:title.trim(),p_slug:safeSlug,p_description:description.trim(),p_official_url:official.href,p_affiliate_url:affiliateUrl ? new URL(affiliateUrl).href : null});if(error)throw error;setTitle("");setSlug("");setDescription("");setOfficialUrl("");setAffiliateUrl("");setStatus("Draft created. Review the destination and supporting rights/consent records before publishing.");await loadQueue();}catch(err){setStatus(err instanceof Error?err.message:"Could not create draft.");}finally{setBusy(false);}};
  const publish=async(id:string)=>{if(!supabase||!rightsConfirmed)return;setStatus("");const {error}=await supabase.from("listings").update({publication_status:"published",verification_status:"verified",published_at:new Date().toISOString()}).eq("id",id);if(error)setStatus(error.message);else{setRightsConfirmed(false);setStatus("Listing published.");await loadQueue();}};
  const unpublish=async(id:string)=>{if(!supabase)return;const {error}=await supabase.from("listings").update({publication_status:"archived"}).eq("id",id);if(error)setStatus(error.message);else{setStatus("Listing archived.");await loadQueue();}};
  return <main className="shell admin-page"><Eyebrow>NOIR / ADMIN</Eyebrow><h1>Publishing studio.</h1><p>Create a draft listing, verify the destination, then publish only after a documented rights and safety review.</p>
    <form className="admin-form" onSubmit={submit}><label>Listing title<input required value={title} onChange={e=>{setTitle(e.target.value);if(!slug)setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""));}}/></label><label>URL slug<input required pattern="[a-z0-9-]+" value={slug} onChange={e=>setSlug(e.target.value)}/></label><label>Description<textarea required maxLength={1000} rows={4} value={description} onChange={e=>setDescription(e.target.value)}/></label><label>Official destination URL<input required type="url" placeholder="https://…" value={officialUrl} onChange={e=>setOfficialUrl(e.target.value)}/></label><label>Affiliate URL (optional)<input type="url" placeholder="https://…" value={affiliateUrl} onChange={e=>setAffiliateUrl(e.target.value)}/></label><button className="button button-gold" disabled={busy}>{busy?"Creating…":"Create draft"} <ArrowRight size={16}/></button>{status&&<p className="notice-inline">{status}</p>}</form>
    <CommunityManager/><section className="admin-queue"><div className="section-title"><div><Eyebrow>EDITORIAL REVIEW</Eyebrow><h2>Listing queue</h2></div><button className="button button-outline" onClick={()=>void loadQueue()}>Refresh</button></div>
      <label className="rights-confirm"><input type="checkbox" checked={rightsConfirmed} onChange={e=>setRightsConfirmed(e.target.checked)}/> I have reviewed the destination and have documented authority, performer consent, age eligibility and applicable compliance checks.</label>
      {queue.length?queue.map(item=><div className="queue-row" key={item.id}><div><strong>{item.title}</strong><span>{item.slug} · {item.verification_status} · {item.publication_status}</span></div><div className="queue-actions">{item.publication_status==="published"?<button className="button button-outline" onClick={()=>void unpublish(item.id)}>Archive</button>:<button className="button button-gold" disabled={!rightsConfirmed} onClick={()=>void publish(item.id)}>Verify & publish</button>}</div></div>):<div className="empty-state"><p>No listings yet. Add the first draft above.</p></div>}
    </section><section className="admin-queue"><div className="section-title"><div><Eyebrow>TRUST & SAFETY</Eyebrow><h2>Open reports</h2></div><button className="button button-outline" onClick={()=>void loadReports()}>Refresh</button></div>{reports.length?reports.map(report=><div className="queue-row" key={report.id}><div><strong>{report.reason}</strong><span>{report.target_type} · {report.target_id} · {report.status}</span><p className="report-details">{report.details||"No additional details supplied."}</p></div><div className="queue-actions"><button className="button button-outline" onClick={()=>void resolveReport(report.id,"dismissed")}>Dismiss</button><button className="button button-gold" onClick={()=>void resolveReport(report.id,"resolved")}>Resolve</button></div></div>):<div className="empty-state"><p>No open reports. New reports will appear here for review.</p></div>}</section><p className="muted-copy">Only accounts granted the admin role in the database can access this page. NOIR must not list leaked, pirated, stolen, non-consensual or otherwise unlawful material. Keep evidence of rights and consent outside the public listing database with appropriately restricted access.</p></main>;
}
const legalCopy:Record<string,{title:string;body:string[]}>={
  about:{title:"A more considered internet.",body:["NOIR is an independent discovery and community directory. We help adults find creators, communities and third-party destinations through curated listings and official links.","NOIR does not host or re-upload third-party media. Listings are reviewed before publication and may be removed when rights, consent or safety concerns arise."]},
  guidelines:{title:"Community guidelines.",body:["NOIR is an adults-only service. Do not post or request content involving minors, non-consensual intimate imagery, coercion, trafficking, hidden-camera material, or anyone whose age or consent cannot be verified.","Do not upload copyrighted or intimate material unless you have documented authority to distribute it. No doxxing, threats, harassment, impersonation, spam, or illegal activity.","Use the reporting process to flag suspected abuse, unlawful content, rights violations or unsafe links. Moderators may remove content or suspend accounts while reviewing reports."]},
  privacy:{title:"Privacy, by design.",body:["NOIR uses account information to provide membership features, saved listings and community participation. We aim to collect only what is needed to operate the service.","Do not submit sensitive personal information in public profile fields or discussions. Production launch requires a final privacy review, retention schedule, cookie/analytics review and a contact for privacy requests."]},
  terms:{title:"Terms of use.",body:["NOIR is a discovery and community service for adults. You are responsible for complying with the laws that apply where you access the service and for the terms of third-party destinations.","Listings are editorial references, not endorsements or guarantees. Third-party services operate independently. We may restrict access, remove listings or suspend accounts to protect users, rights holders and the service.","These draft terms are not legal advice and must be reviewed for the jurisdictions in which NOIR operates before launch."]},
  dmca:{title:"Rights, consent & takedowns.",body:["NOIR's initial model is official outbound links and curated descriptions, not hosting third-party videos or images. We do not accept leaked, pirated, stolen or non-consensual intimate material.","Rights holders and affected individuals should be able to report a listing or link with the URL, a description of the concern and a safe contact method. Reports should be reviewed promptly; disputed listings should be unpublished while credible rights or consent concerns are investigated.","A formal takedown contact, response timeline and repeat-infringer process must be configured before public launch."]},
  "affiliate-disclosure":{title:"Affiliate disclosure.",body:["Some NOIR outbound links may be affiliate links. If you follow one and make a purchase or sign up, NOIR may earn a commission at no additional cost to you.","Affiliate relationships do not determine whether a listing is published. Listings must meet NOIR's editorial, safety and rights review standards."]},
  contact:{title:"Contact NOIR.",body:["For safety, rights, privacy or account issues, a monitored contact address and formal reporting workflow must be configured before public launch.","Do not send intimate images or sensitive identity documents by email."]}
};
function LegalPage({page}:{page:string}){const content=legalCopy[page]??{title:"NOIR",body:["This page is being prepared."]};return <main className="shell legal-page"><Eyebrow>NOIR / INFORMATION</Eyebrow><h1>{content.title}</h1>{content.body.map((p,i)=><p key={i}>{p}</p>)}<Link to="/explore" className="button button-outline">Explore NOIR <ArrowRight size={16}/></Link></main>;}
function NotFound(){return <main className="simple-page shell"><Eyebrow>404 / NOT FOUND</Eyebrow><h1>This page is elsewhere.</h1><Link to="/" className="button button-gold">Back to NOIR <ArrowRight size={16}/></Link></main>;}
function AppRoutes(){return <><Header/>{isOfflinePreview && <div role="status" style={{padding:"12px 24px",background:"#3a2f21",color:"#fff",textAlign:"center",fontSize:"14px"}}>Local visual preview — database and account features are disabled.</div>}<Routes><Route path="/" element={<HomePage/>}/><Route path="/explore" element={<ExplorePage/>}/><Route path="/listing/:slug" element={<ListingPage/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/forgot-password" element={<PasswordRecovery/>}/><Route path="/reset-password" element={<PasswordRecovery reset/>}/><Route path="/register" element={<AuthPage mode="register"/>}/><Route path="/dashboard" element={<Protected><Dashboard/></Protected>}/><Route path="/admin" element={<Protected admin><AdminPage/></Protected>}/><Route path="/communities" element={<CommunitiesPage/>}/><Route path="/community/:slug" element={<CommunityDetail/>}/><Route path="/community/:slug/topic/:topicId" element={<TopicPage/>}/><Route path="/creators" element={<CreatorsPage/>}/><Route path="/about" element={<LegalPage page="about"/>}/><Route path="/guidelines" element={<LegalPage page="guidelines"/>}/><Route path="/privacy" element={<LegalPage page="privacy"/>}/><Route path="/terms" element={<LegalPage page="terms"/>}/><Route path="/dmca" element={<LegalPage page="dmca"/>}/><Route path="/affiliate-disclosure" element={<LegalPage page="affiliate-disclosure"/>}/><Route path="/contact" element={<LegalPage page="contact"/>}/><Route path="*" element={<NotFound/>}/></Routes><Footer/><AgeNotice/></>;}
export default function App(){return <AuthProvider><AppRoutes/></AuthProvider>;}
