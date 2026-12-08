 "use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowLeft, Bell, CalendarDays, Check, ChevronDown, CircleHelp, Clock3, Flag, Languages, LockKeyhole, Menu, Moon, Plus, Search, Settings, ShieldCheck, Sun, Users, Volleyball, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

type Match = { id: string; title: string; venue: string; date: string; time: string; format: string; capacity: number; joined: number; status: string; };
const demoMatches: Match[] = [
  { id:"m1", title:"ماتش الجمعة", venue:"ملعب أبو قلب", date:"2026-12-11", time:"20:00", format:"6 ضد 6", capacity:12, joined:9, status:"التسجيل مفتوح" },
  { id:"m2", title:"ماتش الأحد", venue:"ملعب الجديد", date:"2026-12-13", time:"22:00", format:"7 ضد 7", capacity:14, joined:14, status:"اكتمل العدد" }
];

export default function Home() {
  const [lang,setLang] = useState("ar");
  const [theme,setTheme] = useState("dark");
  const [matches,setMatches] = useState<Match[]>(demoMatches);
  const [showCreate,setShowCreate] = useState(false);
  const [showSettings,setShowSettings] = useState(false);
  const [title,setTitle] = useState("ماتش جديد");
  const [venue,setVenue] = useState("ملعب أبو قلب");
  const [date,setDate] = useState("2026-12-18");
  const [time,setTime] = useState("20:00");
  const [home,setHome] = useState("6");
  const [away,setAway] = useState("6");
  const [notice,setNotice] = useState("");
  const [user,setUser] = useState("ضيف");
  const [menu,setMenu] = useState(false);

  useEffect(() => {
    const l = localStorage.getItem("jk-lang"); const t = localStorage.getItem("jk-theme");
    if (l) setLang(l); if (t) setTheme(t);
    const supabase = getSupabase();
    if (supabase) {
      supabase.auth.getUser().then(async ({data}) => {
        if (data.user) {
          setUser(data.user.user_metadata?.full_name || data.user.email || "مستخدم");
          const { data: rows } = await supabase.from("matches").select("id,title,venue_name,starts_at,home_team_size,away_team_size,status,participants(count)").eq("organizer_id", data.user.id).order("starts_at", {ascending:true});
          if (rows) setMatches(rows.map((r:any) => ({id:r.id,title:r.title,venue:r.venue_name,date:new Date(r.starts_at).toLocaleDateString("en-CA"),time:new Date(r.starts_at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit",hour12:false}),format:`${r.home_team_size} ضد ${r.away_team_size}`,capacity:r.home_team_size+r.away_team_size,joined:r.participants?.[0]?.count || 0,status:r.status === "full" ? "اكتمل العدد" : "التسجيل مفتوح"})));
        }
      });
    }
  }, []);

  const isAr = lang === "ar";
  const total = Number(home) + Number(away);
  const copy = useMemo(() => isAr ? {
    eyebrow:"منصة تنظيم مباريات الأصدقاء", headline:"الماتش عليك… والتنظيم علينا",
    sub:"أنشئ حجزك، ابعت رابط الدعوة، واجمع فريقك من غير لخبطة.",
    new:"إنشاء ماتش", upcoming:"مبارياتك", viewAll:"عرض الكل", active:"مفتوح للتسجيل",
    players:"لاعب", joined:"مسجل", remaining:"متبقي", tools:"مساحة اللعب",
    quick:"كل اللي محتاجه لماتشك", venues:"الملاعب", reports:"البلاغات", admin:"لوحة المالك",
    settings:"الإعدادات", language:"اللغة", appearance:"المظهر", dark:"داكن", light:"فاتح",
    createTitle:"إنشاء ماتش جديد", matchName:"اسم الماتش", venueName:"الملعب", chooseDate:"التاريخ",
    chooseTime:"الساعة", teamA:"الفريق الأول", teamB:"الفريق الثاني", create:"إنشاء الحجز",
    cancel:"إلغاء", done:"تم إنشاء الماتش في العرض التجريبي", login:"تسجيل الدخول", footer:"كل المراكز.. كل الماتشات"
  } : {
    eyebrow:"Friends football match manager", headline:"Your match. Our organization.",
    sub:"Create a match, share an invite link, and bring your team together.",
    new:"Create match", upcoming:"Your matches", viewAll:"View all", active:"Registration open",
    players:"players", joined:"joined", remaining:"spots left", tools:"Playground",
    quick:"Everything your match needs", venues:"Venues", reports:"Reports", admin:"Owner panel",
    settings:"Settings", language:"Language", appearance:"Appearance", dark:"Dark", light:"Light",
    createTitle:"Create a match", matchName:"Match name", venueName:"Venue", chooseDate:"Date",
    chooseTime:"Time", teamA:"Team A", teamB:"Team B", create:"Create match",
    cancel:"Cancel", done:"Demo match created", login:"Sign in", footer:"Every position. Every match."
  },[isAr]);

  function setLanguage(v:string){setLang(v);localStorage.setItem("jk-lang",v);}
  function setAppearance(v:string){setTheme(v);localStorage.setItem("jk-theme",v);}
  async function createMatch(e:React.FormEvent){
    e.preventDefault();
    const sb=getSupabase();
    if(!sb){setNotice(isAr?"اربط المشروع أولًا بإضافة بيانات Supabase إلى .env.local":"Connect Supabase first by adding its values to .env.local");return;}
    const {data:{user:authUser}}=await sb.auth.getUser();
    if(!authUser){setNotice(isAr?"سجّل الدخول أولًا قبل إنشاء الحجز":"Please sign in before creating a match");return;}
    const startsAt=new Date(`${date}T${time}:00`);
    if(Number.isNaN(startsAt.getTime()) || startsAt.getTime() <= Date.now()){setNotice(isAr?"اختار موعدًا في المستقبل":"Choose a future date and time");return;}
    const {data,error}=await sb.from("matches").insert({organizer_id:authUser.id,title,venue_name:venue,starts_at:startsAt.toISOString(),home_team_size:Number(home),away_team_size:Number(away),registration_deadline:new Date(startsAt.getTime()-30*60*1000).toISOString()}).select("id,title,venue_name,starts_at,home_team_size,away_team_size,status").single();
    if(error){setNotice(isAr?`تعذر حفظ الحجز: ${error.message}`:`Could not save match: ${error.message}`);return;}
    const m:Match={id:data.id,title:data.title,venue:data.venue_name,date,time,format:`${data.home_team_size} ضد ${data.away_team_size}`,capacity:Number(home)+Number(away),joined:0,status:copy.active};
    setMatches([m,...matches]);setShowCreate(false);setNotice(isAr?"تم حفظ المباراة في قاعدة البيانات بنجاح":"Match saved to your database");setTimeout(()=>setNotice(""),3500);
  }
  async function signIn(){const sb=getSupabase();if(!sb){setNotice(isAr?"أضف بيانات Supabase في ملف البيئة لتفعيل تسجيل الدخول.":"Add Supabase credentials to enable sign in.");return;}const email=prompt(isAr?"اكتب بريدك الإلكتروني":"Enter your email");if(!email)return;const {error}=await sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin}});setNotice(error?error.message:(isAr?"راجع بريدك واضغط رابط الدخول، ثم حدّث الصفحة":"Check your email and click the sign-in link, then refresh"));}

  return <main className={theme==="light"?"app light":"app"} dir={isAr?"rtl":"ltr"}>
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark"><Volleyball size={22}/></span><span>JOKR <b>KORA</b><small>FOOTBALL MATCH MANAGER</small></span></a>
      <nav className="desktop-nav"><a className="selected" href="#matches">{isAr?"الرئيسية":"Home"}</a><a href="#matches">{isAr?"مبارياتي":"My matches"}</a><a href="#features">{isAr?"المميزات":"Features"}</a></nav>
      <div className="top-actions"><button className="icon-btn" aria-label="Notifications"><Bell size={18}/></button><button className="profile" onClick={()=>setShowSettings(true)}><span className="avatar"><img src="/founder-ibrahim.jpg" alt="Ibrahim Sobhy" /></span><span>{user}</span><ChevronDown size={14}/></button><button className="icon-btn mobile-menu" onClick={()=>setMenu(!menu)}><Menu size={19}/></button></div>
    </header>
    {menu&&<div className="mobile-nav"><a href="#matches">{isAr?"مبارياتي":"My matches"}</a><a href="#features">{isAr?"المميزات":"Features"}</a><button onClick={()=>setShowSettings(true)}>{copy.settings}</button></div>}
    <section className="hero">
      <div className="hero-copy"><div className="eyebrow"><span className="pulse"/> {copy.eyebrow}</div><h1>{copy.headline.split("…")[0]}<br/><em>{isAr?"والتنظيم علينا":"organized for you"}</em></h1><p>{copy.sub}</p><div className="hero-actions"><button className="primary" onClick={()=>setShowCreate(true)}><Plus size={18}/>{copy.new}</button><button className="secondary" onClick={signIn}>{copy.login}<ArrowLeft size={16}/></button></div><div className="hero-proof"><span><ShieldCheck size={15}/> {isAr?"خصوصية وتحكم":"Privacy & control"}</span><span><Users size={15}/> {isAr?"لعبتك مع أصحابك":"Your friends, your game"}</span></div></div>
      <div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="ball"><Volleyball size={88} strokeWidth={1.15}/></div><div className="float-card card-top"><span className="mini-dot"/> LIVE MATCH <b>+{matches.length}</b></div><div className="float-card card-bottom"><Users size={16}/><span>{isAr?"فريقك جاهز؟":"Your team ready?"}</span></div><div className="hero-glow"/></div>
    </section>
    <section className="stats"><div><span className="stat-icon"><CalendarDays/></span><div><b>{matches.length.toString().padStart(2,"0")}</b><small>{isAr?"مبارياتك":"Your matches"}</small></div></div><div><span className="stat-icon"><Users/></span><div><b>{matches.reduce((a,m)=>a+m.joined,0)}</b><small>{isAr?"لاعب مسجل":"Players joined"}</small></div></div><div><span className="stat-icon"><Activity/></span><div><b>{matches.filter(m=>m.joined<m.capacity).length}</b><small>{isAr?"تسجيل مفتوح":"Open registration"}</small></div></div></section>
    <section className="matches-section" id="matches"><div className="section-heading"><div><div className="eyebrow">{isAr?"نظّم لعبتك":"MANAGE YOUR GAME"}</div><h2>{copy.upcoming}</h2></div><button className="text-button" onClick={()=>setShowCreate(true)}>{copy.new}<Plus size={17}/></button></div>
      <div className="match-grid">{matches.map((m,i)=><article className="match-card" key={m.id}><div className="match-card-top"><span className={m.joined===m.capacity?"status full":"status"}>{m.joined===m.capacity?(isAr?"اكتمل العدد":"Full"):copy.active}</span><span className="match-index">MATCH / {(i+1).toString().padStart(2,"0")}</span></div><h3>{m.title}</h3><div className="venue-line"><span className="venue-symbol"><Volleyball size={16}/></span>{m.venue}</div><div className="match-meta"><span><CalendarDays size={15}/>{m.date}</span><span><Clock3 size={15}/>{m.time}</span><span className="format">{m.format}</span></div><div className="capacity"><div className="capacity-label"><span>{m.joined} / {m.capacity} {copy.players}</span><b>{Math.round(m.joined/m.capacity*100)}%</b></div><div className="progress"><span style={{width:`${Math.min(100,m.joined/m.capacity*100)}%`}}/></div></div><div className="match-footer"><span>{m.capacity-m.joined} {copy.remaining}</span><button onClick={()=>setNotice(isAr?"تفاصيل المباراة ستُفعّل بعد ربط قاعدة البيانات.":"Match details will be enabled after database setup.")}>{isAr?"التفاصيل":"Details"}<ArrowLeft size={15}/></button></div></article>)}</div>
    </section>
    <section className="features" id="features"><div className="section-heading"><div><div className="eyebrow">{copy.tools}</div><h2>{copy.quick}</h2></div></div><div className="feature-grid"><div className="feature"><Users/><b>{isAr?"قوائم اللاعبين":"Player lists"}</b><span>{isAr?"أساسيون، انتظار، ومقربون في مكان واحد":"Players, waitlist and friends in one place"}</span></div><div className="feature"><LockKeyhole/><b>{isAr?"تحكم وخصوصية":"Control & privacy"}</b><span>{isAr?"صلاحيات واضحة لكل منظم ومساعد":"Clear organizer and assistant permissions"}</span></div><div className="feature"><Flag/><b>{isAr?"بلاغات ومراجعة":"Reports & moderation"}</b><span>{isAr?"إبلاغ ومراجعة للحفاظ على مجتمع محترم":"Reporting and moderation for a safer community"}</span></div><div className="feature"><ShieldCheck/><b>{isAr?"أمان متعدد الطبقات":"Layered security"}</b><span>{isAr?"حماية الحسابات والبيانات والصلاحيات":"Account, data and access protection"}</span></div></div></section>
    <footer><div className="footer-brand">JOKR <b>KORA</b></div><span>{copy.footer} · Founded by Ibrahim Sobhy · © 2026 JOKR KORA</span><button className="settings-link" onClick={()=>setShowSettings(true)}><Settings size={15}/>{copy.settings}</button></footer>
    {notice&&<div className="toast"><Check size={17}/>{notice}<button onClick={()=>setNotice("")}><X size={15}/></button></div>}
    {showCreate&&<div className="modal-backdrop" onClick={()=>setShowCreate(false)}><form className="modal" onSubmit={createMatch} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">NEW GAME</span><h2>{copy.createTitle}</h2></div><button type="button" className="icon-btn" onClick={()=>setShowCreate(false)}><X/></button></div><label>{copy.matchName}<input value={title} onChange={e=>setTitle(e.target.value)} required/></label><label>{copy.venueName}<select value={venue} onChange={e=>setVenue(e.target.value)}><option>ملعب أبو قلب</option><option>ملعب الجديد</option><option>ملعب آخر</option></select></label><div className="form-row"><label>{copy.chooseDate}<input type="date" value={date} onChange={e=>setDate(e.target.value)} required/></label><label>{copy.chooseTime}<input type="time" value={time} onChange={e=>setTime(e.target.value)} required/></label></div><div className="form-row"><label>{copy.teamA}<input type="number" min="1" max="30" value={home} onChange={e=>setHome(e.target.value)} required/></label><label>{copy.teamB}<input type="number" min="1" max="30" value={away} onChange={e=>setAway(e.target.value)} required/></label></div><div className="total-box"><span>{isAr?"إجمالي اللاعبين":"Total players"}</span><b>{total} {copy.players}</b></div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setShowCreate(false)}>{copy.cancel}</button><button className="primary" type="submit">{copy.create}<ArrowLeft size={16}/></button></div></form></div>}
    {showSettings&&<div className="modal-backdrop" onClick={()=>setShowSettings(false)}><div className="modal settings-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">PREFERENCES</span><h2>{copy.settings}</h2></div><button className="icon-btn" onClick={()=>setShowSettings(false)}><X/></button></div><div className="setting-row"><div><Languages/><span>{copy.language}</span></div><select value={lang} onChange={e=>setLanguage(e.target.value)}><option value="ar">العربية</option><option value="en">English</option></select></div><div className="setting-row"><div>{theme==="dark"?<Moon/>:<Sun/>}<span>{copy.appearance}</span></div><select value={theme} onChange={e=>setAppearance(e.target.value)}><option value="dark">{copy.dark}</option><option value="light">{copy.light}</option><option value="system">System</option></select></div><div className="owner-note"><ShieldCheck/><div><b>{isAr?"لوحة المالك":"Owner console"}</b><small>{isAr?"صلاحية المالك تُمنح من قاعدة البيانات فقط بعد إعداد المشروع.":"Owner privileges are assigned server-side after setup."}</small></div></div></div></div>}
  </main>;
}