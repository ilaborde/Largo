import type { Metadata } from "next";
import LargoApp from "./LargoApp";

export const metadata: Metadata = {
  title: "Largo — Cuaderno de guitarra",
  description: "Capturá tablaturas, ideas y ejercicios mientras todavía están sonando.",
};

export default function Home() {
  return <LargoApp />;
}
