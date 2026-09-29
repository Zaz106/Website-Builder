import type { BlockComponentProps } from "@/core/blocks";
import type { Content } from "./index";
import s from "@/blocks/_shared/homepages.module.css";
export default function Section({id,content}:BlockComponentProps<Content>) {return <section className={s.section} data-layout="storyWide" aria-labelledby={id+"-heading"}><div className={s.inner}><div className={s.copy}>{content.showEyebrow && <p data-slot="eyebrow" className={s.eyebrow}>{content.eyebrow}</p>}<h2 id={id+"-heading"} data-slot="heading" className={s.heading}>{content.heading}</h2>{content.showBody && <p data-slot="body" className={s.body}>{content.body}</p>}</div>{content.showImage && <div data-slot="image" className={s.image}><img src={content.image.src} alt={content.image.alt} loading="lazy" /></div>}</div></section>;}
