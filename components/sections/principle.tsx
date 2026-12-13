import { StoryField } from "../story-field";
import { SectionHeading } from "../section-heading";
import styles from "./principle.module.css";

const chapters = [
  {
    label: "Origin",
    title: "Start with a question.",
    copy: "Before opening an editor, identify the decision someone needs to make. That gives the project a centre.",
    image: "/forms/wire.webp",
  },
  {
    label: "Deconstruct",
    title: "Take it apart.",
    copy: "Separate inputs, assumptions and constraints. In a tender, a single mandatory clause can change the whole decision.",
    image: "/forms/shards.webp",
  },
  {
    label: "Connect",
    title: "Find the structure.",
    copy: "Give each requirement a source. Give each visit a travel time. The relationships determine what the system can do.",
    image: "/forms/network.webp",
  },
  {
    label: "One",
    title: "Test the whole thing.",
    copy: "Trace a memo back to its documents. Replay a route against its time budget. A working prototype gives you something you can check.",
    image: "/forms/one.webp",
  },
];

export function Principle() {
  return (
    <section id="principle" className="section container" aria-labelledby="principle-title">
      <SectionHeading>The principle</SectionHeading>
      <div className="section-lead">
        <h2 id="principle-title">
          From a thought
          <br />
          to a system<span>.</span>
        </h2>
        <p>
          Follow one form through four stages. The same 240 triangles carry the idea from a single point
          of intent to a finished figure.
        </p>
      </div>
      <StoryField forms={chapters.map(({ label, image }) => ({ label, image }))}>
        {chapters.map((chapter, i) => (
          <li key={chapter.label} className={styles.chapter}>
            <div className={styles.words}>
              <p className="micro">
                {String(i + 1).padStart(2, "0")} / {chapter.label}
              </p>
              <h3>{chapter.title}</h3>
              <p>{chapter.copy}</p>
            </div>
            <img src={chapter.image} width="800" height="800" loading="lazy" alt="" />
          </li>
        ))}
      </StoryField>
    </section>
  );
}
