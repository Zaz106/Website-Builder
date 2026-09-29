import type { BlockComponentProps } from "@/core/blocks";
import type { Content } from "./index";
import s from "@/blocks/_shared/homepages.module.css";
export default function Section({id,content}:BlockComponentProps<Content>) {return <section className={s.section} data-layout="quotes" aria-labelledby={id+"-heading"}><div className={s.inner}><div className={s.copy}>{content.showEyebrow && <p data-slot="eyebrow" className={s.eyebrow}>{content.eyebrow}</p>}<h2 id={id+"-heading"} data-slot="heading" className={s.heading}>{content.heading}</h2></div><div className={s.items}>{content.items.map((item, i) => <article key={item._key ?? i} data-item-key={item._key} data-slot="card" className={s.card}>
 
 <div className={s.cardContent}><h3 data-slot="itemTitle">{item.title}</h3>
 
 <blockquote data-slot="itemBody">{item.body}</blockquote>
 
 </div></article>)}</div></div></section>;}
