import Image from "next/image";
import Link from "next/link";

export function SpotfixLogo() {
  return (
    <Link className="brand" href="/" aria-label="SpotFix home">
      <Image src="/SpotFix_Logo_V2.png" alt="" width={30} height={30} />
      <span className="spotfix-logo-text">SpotFix</span>
    </Link>
  );
}