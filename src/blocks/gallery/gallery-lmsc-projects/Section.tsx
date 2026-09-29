import type { BlockComponentProps } from "@/core/blocks";
import type { Content } from "./index";
import s from "@/blocks/_shared/homepages.module.css";
export default function Section({id,content}:BlockComponentProps<Content>) {return <section className={s.section} data-layout="projectCards" aria-labelledby={id+"-heading"}><div className={s.inner}><div className={s.copy}>{content.showEyebrow && <p data-slot="eyebrow" className={s.eyebrow}>{content.eyebrow}</p>}<h2 id={id+"-heading"} data-slot="heading" className={s.heading}>{content.heading}</h2></div><div className={s.items}>{content.items.map((item, i) => <article key={item._key ?? i} data-item-key={item._key} data-slot="card" className={s.card}>
 <div data-slot="itemImage" className={s.cardImage}><img src={item.image.src} alt={item.image.alt} loading="lazy" /></div>
 <div className={s.cardContent}><h3 data-slot="itemTitle">{item.title}</h3>
 
 <p data-slot="itemBody">{item.body}</p>
 <a data-slot="itemAction" className={s.cardAction} href={item.action.href} target={item.action.newTab ? "_blank" : undefined} rel={item.action.newTab ? "noopener noreferrer" : undefined}>{item.action.label} <span aria-hidden="true">↗</span></a>
 </div></article>)}</div></div></section>;}
