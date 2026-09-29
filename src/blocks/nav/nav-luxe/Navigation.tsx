"use client";
import {useState,useRef} from "react";
import type {BlockComponentProps} from "@/core/blocks";
import type {Content} from "./index";
import s from "@/blocks/_shared/navigation.module.css";
export default function Navigation({id,content,state}:BlockComponentProps<Content>){
 const [expanded,setExpanded]=useState(false);const toggle=useRef<HTMLButtonElement>(null);
 const open=state?.menu ? state.menu==="open" : expanded;
 return <header className={s.header} data-family="luxe" onKeyDown={e=>{if(e.key==="Escape"){setExpanded(false);toggle.current?.focus();}}}>
 <div className={s.inner}><a data-slot="brand" className={s.brand} href={content.home.href}>{content.brand}</a>
 <button ref={toggle} type="button" data-slot="menuToggle" className={s.toggle} aria-expanded={open} aria-controls={id+"-menu"} onClick={()=>setExpanded(!open)}>{open?"Close":"Menu"}</button>
 <nav id={id+"-menu"} aria-label={content.brand+" navigation"} className={s.nav} data-open={open} data-forced={state?.menu==="open"}>
 {content.links.map((item,i)=><a key={item._key??i} data-item-key={item._key} data-slot="navigation" href={item.link.href} target={item.link.newTab?"_blank":undefined} rel={item.link.newTab?"noopener noreferrer":undefined} onClick={()=>setExpanded(false)}>{item.link.label}</a>)}
 </nav><div className={s.actions}>{content.actions.map((item,i)=><a key={item._key??i} data-item-key={item._key} data-slot="action" className={s.action} href={item.link.href} target={item.link.newTab?"_blank":undefined} rel={item.link.newTab?"noopener noreferrer":undefined}>{item.link.label}</a>)}</div></div></header>;
}
