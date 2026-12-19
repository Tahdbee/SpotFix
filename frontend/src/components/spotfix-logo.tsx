import Image from "next/image";

export function SpotfixLogo() {
  return (
    <>
      <Image src="/SpotFix_Logo_V2.png" alt="" width={30} height={30} />
      <span className="spotfix-logo-text">SpotFix</span>
    </>
  );
}