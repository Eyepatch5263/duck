import Image from "next/image";

export function Brand() {
  return (
    <a className="brand" href="/">
      <Image
        className="brand-wordmark"
        src="/duck-wordmark.png"
        alt="Duck"
        width={2172}
        height={724}
        sizes="(max-width: 700px) 116px, 148px"
        priority
      />
    </a>
  );
}
