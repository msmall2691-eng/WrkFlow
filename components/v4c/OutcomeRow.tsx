import Image from "next/image";

import { delay } from "@/components/stage/reveal";

/*
  One outcome, one proof. The complaint is the heading, the detail under
  it is the service's own `pain` line from `lib/content.ts`, and beside
  it sits a real screen of the real thing that answers it.

  Nothing here names a category. The four headings *are* the taxonomy,
  and they are asked once, on this page, in this component.
*/
export type OutcomeRowProps = {
  /** The complaint, in the words somebody uses about their own week. */
  heading: string;
  /** `services[].pain` — never retyped here. */
  pain: string;
  /** `services[].example.client` and `.built`, also from content. */
  name: string;
  built: string;
  shot: string;
  alt: string;
  /** Portrait rows flip, so the eye does not run down one straight edge. */
  flip?: boolean;
};

export default function OutcomeRow({
  heading,
  pain,
  name,
  built,
  shot,
  alt,
  flip = false,
}: OutcomeRowProps) {
  return (
    <section className={`v4c-row${flip ? " v4c-row-flip" : ""}`}>
      <div className="wrap v4c-grid">
        <div className="v4c-said">
          <h2 data-reveal="">{heading}</h2>
          <p className="v4c-pain" data-reveal="" style={delay(0.06)}>
            {pain}
          </p>
        </div>

        <figure className="v4c-fig" data-reveal="" style={delay(0.1)}>
          <div className="v4c-frame">
            <Image
              src={shot}
              alt={alt}
              width={1600}
              height={1000}
              sizes="(max-width: 900px) 100vw, 620px"
            />
          </div>
          <figcaption className="v4c-cap">
            <span className="v4c-name">{name}</span>
            {built}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
