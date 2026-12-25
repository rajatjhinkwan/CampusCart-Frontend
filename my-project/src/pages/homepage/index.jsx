import { lazy, Suspense, useState } from "react";
import { MapPin } from "lucide-react";
import Navbar from "../../components/navbar";
import MarketplaceHero from "../../components/body/Ads.jsx";
import Categories from "./components/Categories";
import LatestListings from "./components/LatestListings";
import TrustBy from "../../components/body/trustBy.jsx";
import Footer from "../../components/footer";
import "./market.css";

const NearYou = lazy(() => import("./components/NearYou"));

export default function HomePage() {
  const [nearby, setNearby] = useState(false);
  return (
    <>
      <Navbar />
      <main>
        <div className="market-wrap">
          <MarketplaceHero />
          <Categories />
          <LatestListings />
          {!nearby && (
            <button className="market-near" onClick={() => setNearby(true)}>
              <MapPin size={18} /> Show listings near me
            </button>
          )}
        </div>
        {nearby && (
          <Suspense fallback={<p role="status">Loading nearby listings…</p>}>
            <NearYou />
          </Suspense>
        )}
        <TrustBy />
      </main>
      <Footer />
    </>
  );
}
