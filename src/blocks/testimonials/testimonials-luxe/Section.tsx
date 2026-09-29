import type { BlockComponentProps } from "@/core/blocks";
import type { Content } from "./index";
import s from "@/blocks/_shared/homepages.module.css";
export default function Section({id,content}:BlockComponentProps<Content>) {return <section className={s.section} data-layout="quoteFeature" aria-labelledby={id+"-heading"}><div className={s.inner}><div className={s.copy}><h2 id={id+"-heading"} data-slot="heading" className={s.heading}>{content.heading}</h2></div><div className={s.items}>{content.items.map((item, i) => <article key={item._key ?? i} data-item-key={item._key} data-slot="card" className={s.card}>
 <div data-slot="itemImage" className={s.cardImage}><img src={item.image.src} alt={item.image.alt} loading="lazy" /></div>
 <div className={s.cardContent}><h3 data-slot="itemTitle">{item.title}</h3>
 
 <blockquote data-slot="itemBody">{item.body}</blockquote>
 
 </div></article>)}</div></div></section>;}
