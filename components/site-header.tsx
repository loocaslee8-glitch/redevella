"use client";
import Link from "next/link";
import {useState} from "react";
import {Menu,X,ArrowUpRight} from "lucide-react";
const links=[["/services","Services"],["/work","Selected work"],["/process","Our approach"],["/about","About"]];
export function SiteHeader(){const[open,setOpen]=useState(false);return <header className="site-header"><div className="nav-wrap"><Link href="/" className="wordmark">redevella<span className="wordmark-dot">.</span></Link><nav className="desktop-nav" aria-label="Main navigation">{links.map(([href,label])=><Link key={href} href={href}>{label}</Link>)}</nav><Link className="nav-cta" href="/start">Start a project <ArrowUpRight size={15}/></Link><button className="menu-toggle" aria-label={open?"Close menu":"Open menu"} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div>{open&&<nav className="mobile-nav" aria-label="Mobile navigation">{links.map(([href,label])=><Link key={href} href={href} onClick={()=>setOpen(false)}>{label}</Link>)}<Link href="/start" onClick={()=>setOpen(false)}>Start a project <ArrowUpRight size={15}/></Link></nav>}</header>;}
