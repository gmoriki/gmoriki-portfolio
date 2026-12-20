import type { ProjectItem } from "./projects";

export function ToolPicture({ work }: { work: ProjectItem }) {
  return (
    <picture>
      {work.mobile && (
        <source
          media="(max-width: 600px)"
          srcSet={work.mobile.image}
          width={work.mobile.width}
          height={work.mobile.height}
        />
      )}
      <img
        src={work.image}
        alt={work.alt}
        width={work.width}
        height={work.height}
        loading="lazy"
      />
    </picture>
  );
}
