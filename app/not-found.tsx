import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="container missing" id="main" tabIndex={-1}>
      <p className="micro">404 / Page not found</p>
      <h1>
        This route
        <br />
        ends here<span>.</span>
      </h1>
      <p>You can pick up the trail in the project index.</p>
      <a className="button" href="/#work">
        <ArrowLeft size={16} /> Selected work
      </a>
    </main>
  );
}
